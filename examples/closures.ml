let makeAccount = fn(balance) {
  let history = []
  return {
    deposit: fn(x) { balance = balance + x
      push(history, "+" + str(x))
      return balance },
    withdraw: fn(x) {
      if x > balance { return "insufficient funds" }
      balance = balance - x
      push(history, "-" + str(x))
      return balance },
    history: fn() { return history }
  }
}
let acct = makeAccount(100)
print(acct.deposit(50))
print(acct.withdraw(500))
print(acct.withdraw(30))
print(acct.history())
