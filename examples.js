// Generated from the files in examples/
export const EXAMPLES = [
  {
    "name": "Closures",
    "code": "let makeAccount = fn(balance) {\n  let history = []\n  return {\n    deposit: fn(x) { balance = balance + x\n      push(history, \"+\" + str(x))\n      return balance },\n    withdraw: fn(x) {\n      if x > balance { return \"insufficient funds\" }\n      balance = balance - x\n      push(history, \"-\" + str(x))\n      return balance },\n    history: fn() { return history }\n  }\n}\nlet acct = makeAccount(100)\nprint(acct.deposit(50))\nprint(acct.withdraw(500))\nprint(acct.withdraw(30))\nprint(acct.history())\n"
  },
  {
    "name": "Primes",
    "code": "# Sieve of Eratosthenes\nlet sieve = fn(n) {\n  let flags = []\n  for i in range(n + 1) { push(flags, true) }\n  let primes = []\n  let i = 2\n  while i <= n {\n    if flags[i] {\n      push(primes, i)\n      let j = i * i\n      while j <= n { flags[j] = false\n        j = j + i }\n    }\n    i = i + 1\n  }\n  return primes\n}\nprint(\"primes up to 60:\", sieve(60))\n"
  },
  {
    "name": "Words",
    "code": "let text = \"the quick brown fox jumps over the lazy dog the end\"\nlet counts = {}\nfor w in split(text, \" \") {\n  if counts[w] == nil { counts[w] = 0 }\n  counts[w] = counts[w] + 1\n}\nfor k in keys(counts) {\n  if counts[k] > 1 { print(k, \"appears\", counts[k], \"times\") }\n}\nprint(\"distinct words:\", len(counts))\n"
  }
];
