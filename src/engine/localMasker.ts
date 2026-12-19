export type Range = [number, number]
export const mask = '[REDACTED_ZEC_KEY]'
export function redact(text: string, ranges: Range[]) {
  const merged: Range[] = []
  for (const [start, end] of ranges.sort((a, b) => a[0] - b[0])) {
    const prev = merged.at(-1)
    if (prev && prev[1] > start) prev[1] = Math.max(end, prev[1])
    else merged.push([start, end])
  }
  const out: string[] = []
  let cursor = 0
  for (const [a, b] of merged) {
    out.push(text.slice(cursor, a), mask)
    cursor = b
  }
  out.push(text.slice(cursor))
  return { copy: out.join(''), masked: merged.length }
}
