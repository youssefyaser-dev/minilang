import { lex, LangError } from './lexer.js';
import { parse } from './parser.js';

class Env {
  constructor(parent = null) { this.vars = new Map(); this.parent = parent; }
  find(n) { for (let e = this; e; e = e.parent) if (e.vars.has(n)) return e; return null; }
  get(n, line) { const e = this.find(n); if (!e) throw new LangError(`undefined variable '${n}'`, line); return e.vars.get(n); }
  set(n, v, line) { const e = this.find(n); if (!e) throw new LangError(`undefined variable '${n}'`, line); e.vars.set(n, v); }
  def(n, v) { this.vars.set(n, v); }
}
class Return { constructor(v) { this.v = v; } }
class Closure { constructor(params, body, env) { this.params = params; this.body = body; this.env = env; } }

export function show(v) {
  if (v === null || v === undefined) return 'nil';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return '[' + v.map(repr).join(', ') + ']';
  if (v instanceof Closure) return `<fn/${v.params.length}>`;
  if (typeof v === 'function') return '<builtin>';
  if (v instanceof Map) return '{' + [...v].map(([k, x]) => `${k}: ${repr(x)}`).join(', ') + '}';
  return String(v);
}
const repr = (v) => (typeof v === 'string' ? JSON.stringify(v) : show(v));
const truthy = (v) => v !== null && v !== false;
const need = (name, v, type, line) => { if (typeof v !== type) throw new LangError(`${name} expects a ${type}`, line); };

export function run(src, { maxSteps = 200000, onPrint = () => {} } = {}) {
  const globals = new Env(); let steps = 0;
  const lines = [];
  const print = (s) => { lines.push(s); onPrint(s); };
  const builtins = {
    print: (...a) => { print(a.map(show).join(' ')); return null; },
    len: (x) => (Array.isArray(x) || typeof x === 'string' ? x.length : x instanceof Map ? x.size : (() => { throw new LangError('len of a non-collection'); })()),
    push: (l, x) => { l.push(x); return l; },
    pop: (l) => l.pop() ?? null,
    range: (a, b) => { if (b === undefined) { b = a; a = 0; } const o = []; for (let i = a; i < b; i++) o.push(i); return o; },
    str: show, num: (s) => { const n = Number(s); if (Number.isNaN(n)) throw new LangError(`cannot convert ${repr(s)} to a number`); return n; },
    keys: (m) => [...m.keys()], floor: Math.floor, sqrt: Math.sqrt, abs: Math.abs,
    map: (l, f) => l.map((x) => call(f, [x])), filter: (l, f) => l.filter((x) => truthy(call(f, [x]))),
    reduce: (l, f, init) => l.reduce((a, x) => call(f, [a, x]), init),
    join: (l, s) => l.map(show).join(s), split: (s, d) => s.split(d),
    upper: (s) => s.toUpperCase(), type: (v) => (v === null ? 'nil' : Array.isArray(v) ? 'list' : v instanceof Map ? 'map' : v instanceof Closure || typeof v === 'function' ? 'fn' : typeof v === 'number' ? 'number' : typeof v === 'string' ? 'string' : 'bool'),
  };
  for (const [k, v] of Object.entries(builtins)) globals.def(k, v);

  function call(f, args, line) {
    if (typeof f === 'function') return f(...args);
    if (!(f instanceof Closure)) throw new LangError('value is not callable', line);
    if (args.length !== f.params.length) throw new LangError(`expected ${f.params.length} argument(s) but got ${args.length}`, line);
    const env = new Env(f.env); f.params.forEach((p, i) => env.def(p, args[i]));
    const r = execBlock(f.body, env, false);
    return r instanceof Return ? r.v : null;
  }
  function execBlock(b, env, scope = true) {
    const e = scope ? new Env(env) : env;
    for (const s of b.body) { const r = exec(s, e); if (r instanceof Return) return r; }
    return null;
  }
  function exec(s, env) {
    if (++steps > maxSteps) throw new LangError('step limit exceeded (possible infinite loop)', s.line);
    switch (s.type) {
      case 'let': env.def(s.name, evalx(s.value, env)); return null;
      case 'assign': {
        const v = evalx(s.value, env);
        if (s.target.type === 'id') env.set(s.target.name, v, s.line);
        else {
          const o = evalx(s.target.obj, env), k = evalx(s.target.index, env);
          if (Array.isArray(o)) { if (!Number.isInteger(k) || k < 0 || k >= o.length) throw new LangError('index out of range', s.line); o[k] = v; }
          else if (o instanceof Map) o.set(k, v); else throw new LangError('cannot assign into this value', s.line);
        }
        return null;
      }
      case 'return': return new Return(s.value ? evalx(s.value, env) : null);
      case 'if': return truthy(evalx(s.cond, env)) ? execBlock(s.then, env) : s.other ? execBlock(s.other, env) : null;
      case 'while': while (truthy(evalx(s.cond, env))) { if (++steps > maxSteps) throw new LangError('step limit exceeded (possible infinite loop)', s.line); const r = execBlock(s.body, env); if (r) return r; } return null;
      case 'for': {
        const it = evalx(s.iter, env); if (!Array.isArray(it)) throw new LangError('for expects a list', s.line);
        for (const x of [...it]) { const e = new Env(env); e.def(s.name, x); const r = execBlock(s.body, e, false); if (r) return r; } return null;
      }
      case 'expr': evalx(s.expr, env); return null;
      case 'block': return execBlock(s, env);
    }
    throw new LangError('unknown statement ' + s.type);
  }
  function evalx(n, env) {
    switch (n.type) {
      case 'lit': return n.value;
      case 'id': return env.get(n.name, n.line);
      case 'list': return n.items.map((x) => evalx(x, env));
      case 'map': return new Map(n.pairs.map(([k, v]) => [k, evalx(v, env)]));
      case 'fn': return new Closure(n.params, n.body, env);
      case 'neg': { const v = evalx(n.arg, env); need('unary -', v, 'number', n.line); return -v; }
      case 'not': return !truthy(evalx(n.arg, env));
      case 'logic': { const l = evalx(n.left, env); return n.op === 'and' ? (truthy(l) ? evalx(n.right, env) : l) : (truthy(l) ? l : evalx(n.right, env)); }
      case 'call': return call(evalx(n.callee, env), n.args.map((a) => evalx(a, env)), n.line);
      case 'index': {
        const o = evalx(n.obj, env), k = evalx(n.index, env);
        if (Array.isArray(o) || typeof o === 'string') { if (!Number.isInteger(k)) throw new LangError('index must be an integer', n.line); const v = o[k < 0 ? o.length + k : k]; if (v === undefined) throw new LangError('index out of range', n.line); return v; }
        if (o instanceof Map) return o.has(k) ? o.get(k) : null;
        throw new LangError('value cannot be indexed', n.line);
      }
      case 'bin': return binary(n, evalx(n.left, env), evalx(n.right, env));
    }
    throw new LangError('unknown expression ' + n.type);
  }
  function binary(n, a, b) {
    const op = n.op;
    if (op === '==') return eq(a, b); if (op === '!=') return !eq(a, b);
    if (op === '+') {
      if (typeof a === 'number' && typeof b === 'number') return a + b;
      if (typeof a === 'string' || typeof b === 'string') return show(a) + show(b);
      if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
      throw new LangError('cannot add these values', n.line);
    }
    need(`'${op}'`, a, 'number', n.line); need(`'${op}'`, b, 'number', n.line);
    switch (op) {
      case '-': return a - b; case '*': return a * b;
      case '/': if (b === 0) throw new LangError('division by zero', n.line); return a / b;
      case '%': if (b === 0) throw new LangError('division by zero', n.line); return a % b;
      case '<': return a < b; case '>': return a > b; case '<=': return a <= b; case '>=': return a >= b;
    }
  }
  const eq = (a, b) => (Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x, i) => eq(x, b[i])) : a === b);

  const ast = parse(lex(src));
  execBlock(ast, globals, false);
  return { output: lines, steps };
}
