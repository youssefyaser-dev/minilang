let text = "the quick brown fox jumps over the lazy dog the end"
let counts = {}
for w in split(text, " ") {
  if counts[w] == nil { counts[w] = 0 }
  counts[w] = counts[w] + 1
}
for k in keys(counts) {
  if counts[k] > 1 { print(k, "appears", counts[k], "times") }
}
print("distinct words:", len(counts))
