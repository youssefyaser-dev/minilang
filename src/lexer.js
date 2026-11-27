const KEYWORDS = new Set(['let', 'fn', 'if', 'else', 'while', 'return', 'true', 'false', 'nil', 'and', 'or', 'not', 'for', 'in']);

export class LangError extends Error {
  constructor(message, line = 0) { super(line ? `line ${line}: ${message}` : message); this.line = line; }
}

export function lex(src) {
  const out = []; let i = 0, line = 1;
  const push = (type, value) => out.push({ type, value, line });
  while (i < src.length) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '#') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (/[0-9]/.test(c)) {
      let j = i; while (/[0-9]/.test(src[j] || '')) j++;
      if (src[j] === '.' && /[0-9]/.test(src[j + 1] || '')) { j++; while (/[0-9]/.test(src[j] || '')) j++; }
      push('num', parseFloat(src.slice(i, j))); i = j; continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i; while (/[A-Za-z0-9_]/.test(src[j] || '')) j++;
      const w = src.slice(i, j); push(KEYWORDS.has(w) ? w : 'id', w); i = j; continue;
    }
    if (c === '"') {
      let j = i + 1, s = '';
      while (j < src.length && src[j] !== '"') {
        if (src[j] === '\\') { j++; s += { n: '\n', t: '\t', '"': '"', '\\': '\\' }[src[j]] ?? src[j]; } else s += src[j];
        if (src[j] === '\n') line++;
        j++;
      }
      if (j >= src.length) throw new LangError('unterminated string', line);
      push('str', s); i = j + 1; continue;
    }
    const two = src.slice(i, i + 2);
    if (['==', '!=', '<=', '>='].includes(two)) { push(two, two); i += 2; continue; }
    if ('+-*/%<>=(){}[],;:.'.includes(c)) { push(c, c); i++; continue; }
    throw new LangError(`unexpected character '${c}'`, line);
  }
  out.push({ type: 'eof', value: null, line });
  return out;
}
