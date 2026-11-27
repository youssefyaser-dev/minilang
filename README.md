# Minilang

A small scripting language with a hand-written lexer, Pratt-style parser and tree-walking interpreter, plus a browser playground.

![Playground](docs/screenshots/closures.png)

## The language
```
let fib = fn(n) { if n < 2 { return n }
  return fib(n - 1) + fib(n - 2) }
print(fib(15))                       # 610

let m = {name: "Nile", tags: ["a", "b"]}
m.count = 3
for t in m.tags { print(upper(t)) }
```
- Numbers, strings, booleans, `nil`, lists and maps
- First-class functions and closures, recursion
- `if` / `else if` / `else`, `while`, `for x in list`
- Short-circuit `and` / `or`, `not`
- Builtins: `print len push pop range str num keys map filter reduce join split upper type floor sqrt abs`
- Errors carry line numbers; a step limit stops runaway loops and recursion

## Use
```
node cli.js examples/primes.ml
npm start            # playground at http://localhost:8600
```
Ctrl/Cmd+Enter runs the program in the playground.

## Tests
```
npm test
```
Covers the lexer, precedence, scoping, closures, control flow, builtins, short-circuiting, runtime and parse errors, the step limit and the bundled examples.

## Layout
```
src/lexer.js    tokens and line tracking
src/parser.js   AST
src/interp.js   evaluator and builtins
cli.js          run a file
index.html, app.js, style.css   playground
```

![Dark](docs/screenshots/primes-dark.png)
