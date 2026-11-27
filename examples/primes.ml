# Sieve of Eratosthenes
let sieve = fn(n) {
  let flags = []
  for i in range(n + 1) { push(flags, true) }
  let primes = []
  let i = 2
  while i <= n {
    if flags[i] {
      push(primes, i)
      let j = i * i
      while j <= n { flags[j] = false
        j = j + i }
    }
    i = i + 1
  }
  return primes
}
print("primes up to 60:", sieve(60))
