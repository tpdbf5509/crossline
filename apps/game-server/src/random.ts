// Web Crypto is available in both Node 24 and secure browser contexts.
export function randomInt(min: number, max?: number) {
  if (max === undefined) {
    max = min
    min = 0
  }
  const span = max - min
  if (!Number.isSafeInteger(span) || span < 1 || span > 0x100000000) throw new RangeError()
  const limit = Math.floor(0x100000000 / span) * span
  const word = new Uint32Array(1)
  do {
    crypto.getRandomValues(word)
  } while (word[0] >= limit)
  return min + (word[0] % span)
}
