import { LangError } from './lexer.js';

const PREC = { or: 1, and: 2, '==': 3, '!=': 3, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6 };

export function parse(tokens) {
  let p = 0;
  const peek = () => tokens[p];
  const next = () => tokens[p++];
  const is = (t) => peek().type === t;
  const eat = (t) => { if (!is(t)) throw new LangError(`expected '${t}' but found '${peek().value ?? 'end of input'}'`, peek().line); return next(); };
  const accept = (t) => (is(t) ? next() : null);

  function program() { const body = []; while (!is('eof')) body.push(statement()); return { type: 'block', body }; }
  function block() { eat('{'); const body = []; while (!is('}')) { if (is('eof')) throw new LangError("missing '}'", peek().line); body.push(statement()); } eat('}'); return { type: 'block', body }; }

  function statement() {
    const line = peek().line;
    if (accept('let')) { const name = eat('id').value; eat('='); const value = expression(); accept(';'); return { type: 'let', name, value, line }; }
    if (accept('return')) { const value = is(';') || is('}') ? null : expression(); accept(';'); return { type: 'return', value, line }; }
    if (accept('if')) { const cond = expression(); const then = block(); let other = null; if (accept('else')) other = is('if') ? { type: 'block', body: [statement()] } : block(); return { type: 'if', cond, then, other, line }; }
    if (accept('while')) { const cond = expression(); return { type: 'while', cond, body: block(), line }; }
    if (accept('for')) { const name = eat('id').value; eat('in'); const iter = expression(); return { type: 'for', name, iter, body: block(), line }; }
    const e = expression();
    if (accept('=')) {
      if (e.type !== 'id' && e.type !== 'index') throw new LangError('invalid assignment target', line);
      const value = expression(); accept(';'); return { type: 'assign', target: e, value, line };
    }
    accept(';'); return { type: 'expr', expr: e, line };
  }

  function expression(min = 1) {
    let left = unary();
    for (;;) {
      const t = peek(); const pr = PREC[t.type];
      if (!pr || pr < min) return left;
      next(); const right = expression(pr + 1);
      left = { type: t.type === 'and' || t.type === 'or' ? 'logic' : 'bin', op: t.type, left, right, line: t.line };
    }
  }
  function unary() {
    const t = peek();
    if (accept('-')) return { type: 'neg', arg: unary(), line: t.line };
    if (accept('not')) return { type: 'not', arg: unary(), line: t.line };
    return postfix(primary());
  }
  function postfix(e) {
    for (;;) {
      const line = peek().line;
      if (accept('(')) { const args = []; if (!is(')')) do { args.push(expression()); } while (accept(',')); eat(')'); e = { type: 'call', callee: e, args, line }; }
      else if (accept('[')) { const index = expression(); eat(']'); e = { type: 'index', obj: e, index, line }; }
      else if (accept('.')) { e = { type: 'index', obj: e, index: { type: 'lit', value: eat('id').value }, line }; }
      else return e;
    }
  }
  function primary() {
    const t = next();
    switch (t.type) {
      case 'num': case 'str': return { type: 'lit', value: t.value };
      case 'true': return { type: 'lit', value: true };
      case 'false': return { type: 'lit', value: false };
      case 'nil': return { type: 'lit', value: null };
      case 'id': return { type: 'id', name: t.value, line: t.line };
      case '(': { const e = expression(); eat(')'); return e; }
      case '[': { const items = []; if (!is(']')) do { items.push(expression()); } while (accept(',')); eat(']'); return { type: 'list', items }; }
      case '{': { const pairs = []; if (!is('}')) do { const k = is('str') ? next().value : eat('id').value; eat(':'); pairs.push([k, expression()]); } while (accept(',')); eat('}'); return { type: 'map', pairs }; }
      case 'fn': {
        const params = []; eat('('); if (!is(')')) do { params.push(eat('id').value); } while (accept(',')); eat(')');
        return { type: 'fn', params, body: block() };
      }
      default: throw new LangError(`unexpected '${t.value ?? 'end of input'}'`, t.line);
    }
  }
  return program();
}
