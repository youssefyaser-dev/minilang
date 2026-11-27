import test from 'node:test';
import assert from 'node:assert/strict';
import { lex, LangError } from '../src/lexer.js';
import { parse } from '../src/parser.js';
import { run } from '../src/interp.js';

const out = (src, o) => run(src, o).output;
const fails = (src, re) => assert.throws(() => run(src), (e) => e instanceof LangError && re.test(e.message));

test('lexer tokens, comments and escapes', () => {
  const t = lex('let x = 3.5 # note\n"a\\n"');
  assert.deepEqual(t.map((x) => x.type), ['let', 'id', '=', 'num', 'str', 'eof']);
  assert.equal(t[4].value, 'a\n'); assert.equal(t[4].line, 2);
  fails('"open', /unterminated/); fails('let a = @', /unexpected character/);
});

test('precedence and associativity', () => {
  assert.deepEqual(out('print(1 + 2 * 3, (1 + 2) * 3, 10 - 4 - 3, 2 * 3 % 4)'), ['7 9 3 2']);
  assert.deepEqual(out('print(not true or true, 1 < 2 and 2 < 3, -2 + 5)'), ['true true 3']);
});

test('strings, lists and maps', () => {
  assert.deepEqual(out('print("a" + 1, [1, 2] + [3], len("abc"), "abc"[-1])'), ['a1 [1, 2, 3] 3 c']);
  assert.deepEqual(out('let m = {a: 1, "b c": 2}\nm.a = 5\nm["z"] = 9\nprint(m.a, m["b c"], m.q, len(m))'), ['5 2 nil 3']);
});

test('variables, scope and assignment', () => {
  assert.deepEqual(out('let x = 1\nif true { let x = 2\nx = 3 }\nprint(x)'), ['1']);
  assert.deepEqual(out('let x = 1\nif true { x = 7 }\nprint(x)'), ['7']);
  fails('y = 1', /undefined variable 'y'/);
});

test('functions, recursion and closures', () => {
  assert.deepEqual(out('let fib = fn(n) { if n < 2 { return n }\nreturn fib(n - 1) + fib(n - 2) }\nprint(fib(15))'), ['610']);
  assert.deepEqual(out('let counter = fn() { let c = 0\nreturn fn() { c = c + 1\nreturn c } }\nlet a = counter()\na()\nprint(a(), counter()())'), ['2 1']);
  fails('let f = fn(a) { return a }\nf(1, 2)', /expected 1 argument/);
});

test('control flow', () => {
  assert.deepEqual(out('let s = 0\nfor i in range(5) { s = s + i }\nprint(s)'), ['10']);
  assert.deepEqual(out('let i = 0\nwhile i < 3 { i = i + 1 }\nif i == 2 { print("two") } else if i == 3 { print("three") } else { print("other") }'), ['three']);
  assert.deepEqual(out('let f = fn(l) { for x in l { if x > 2 { return x } }\nreturn nil }\nprint(f([1, 2, 3, 4]))'), ['3']);
});

test('builtins: map, filter, reduce, join', () => {
  assert.deepEqual(out('print(join(map(filter(range(10), fn(x) { return x % 2 == 0 }), fn(x) { return x * x }), ","))'), ['0,4,16,36,64']);
  assert.deepEqual(out('print(reduce([1, 2, 3, 4], fn(a, x) { return a + x }, 0), type([]), type({}), upper("hi"))'), ['10 list map HI']);
});

test('short-circuit logic returns operands', () => {
  assert.deepEqual(out('print(nil or "fallback", 0 and "zero is truthy", false and boom())'), ['fallback zero is truthy false']);
});

test('runtime errors carry line numbers', () => {
  fails('let a = 1\nlet b = a / 0', /line 2: division by zero/);
  fails('print([1][5])', /index out of range/);
  fails('print(1 - "a")', /expects a number/);
  fails('5()', /not callable/);
});

test('parse errors', () => {
  assert.throws(() => parse(lex('let = 3')), /expected 'id'/);
  assert.throws(() => parse(lex('if true { 1')), /missing '}'/);
  assert.throws(() => parse(lex('1 = 2')), /invalid assignment/);
});

test('infinite loops are stopped by the step limit', () => {
  assert.throws(() => run('while true { }', { maxSteps: 1000 }), /step limit/);
  assert.throws(() => run('let f = fn() { return f() }\nf()', { maxSteps: 1000 }), /step limit|call stack/i);
});

import { readFileSync } from 'node:fs';
import { EXAMPLES } from '../examples.js';

test('bundled examples run and match the files', () => {
  for (const e of EXAMPLES) {
    assert.equal(e.code, readFileSync(new URL(`../examples/${e.name.toLowerCase()}.ml`, import.meta.url), 'utf8'));
    assert.ok(run(e.code).output.length > 0);
  }
  assert.deepEqual(run(EXAMPLES[1].code).output, ['primes up to 60: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]']);
});
