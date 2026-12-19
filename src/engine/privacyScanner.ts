import { base58check, decodeAddress } from './address.ts'
import { mask, redact, type Range } from './localMasker.ts'
import type { Finding } from '../../shared/contracts.ts'

export function entropy(s: string) {
  const bytes = new TextEncoder().encode(s),
    counts = new Uint32Array(256)
  for (const b of bytes) counts[b]++
  return counts.reduce((h, n) => (n ? h - (n / bytes.length) * Math.log2(n / bytes.length) : h), 0)
}
export const secretPrefix =
  /\b(?:secret-extended-key-(?:main|test)|zxviews(?:test)?|u(?:fvk|ivk)(?:test)?|secret-spending-key-(?:main|test))[a-z0-9_-]{4,}/gi
export function scanSecrets(text: string, inspectMemo = true) {
  const ranges: Range[] = []
  for (const m of text.matchAll(secretPrefix)) ranges.push([m.index, m.index + m[0].length])
  const named =
    /(?:^|[^\w-])(?:[\w-]{0,128}[_-])?(?:viewing[_-]?key|spending[_-]?key|private[_-]?key|secret[_-]?key|seed(?:[_-]?phrase)?|mnemonic|wif|ufvk|uivk|api[_-]?key)["']?\s*[:=]\s*("[^"\n]*"|'[^'\n]*'|[^\n,}]+)/gi
  for (const m of text.matchAll(named)) {
    let val = m[1].trim()
    // Compound fields and escaped strings cannot safely be masked up to the first comma or quote.
    if (
      val !== mask &&
      (val.startsWith('[') ||
        val.startsWith('{') ||
        val.includes('\\') ||
        (/^["']/.test(val) && val.at(-1) !== val[0]))
    ) {
      ranges.push([0, text.length])
      break
    }
    if (/^(['"]).*\1$/.test(val)) val = val.slice(1, -1)
    if (!val || val === mask) continue
    const pos = m.index + m[0].lastIndexOf(m[1]) + m[1].indexOf(val)
    ranges.push([pos, pos + val.length])
  }
  for (const m of text.matchAll(/\b[5KL9c][1-9A-HJ-NP-Za-km-z]{50,51}\b/g)) {
    const b = base58check(m[0])
    if (b && [128, 239].includes(b[0]) && (b.length === 33 || (b.length === 34 && b[33] === 1)))
      ranges.push([m.index, m.index + m[0].length])
  }
  // Avoid translating offsets across JSON or URL escaping.
  if (/\\"|\\u[0-9a-f]{4}|%[0-9a-f]{2}/i.test(text)) {
    const decoded = text
      .replace(/\\"/g, '"')
      .replace(/\\u([0-9a-f]{4})/gi, (_, v) => String.fromCharCode(parseInt(v, 16)))
      .replace(/%([0-9a-f]{2})/gi, (_, v) => String.fromCharCode(parseInt(v, 16)))
    if (
      decoded !== text &&
      (decoded.search(secretPrefix) >= 0 ||
        /\b(?:mnemonic|seed(?:[_-]?phrase)?|(?:viewing|private|secret|spending|api)[_-]?key|wif|ufvk|uivk)["']?\s*[:=]/i.test(
          decoded,
        ))
    )
      ranges.push([0, text.length])
  }
  // A directly encoded secret in a memo is still visible to anyone with the URI.
  if (inspectMemo)
    for (const m of text.matchAll(/[?&]memo(?:\.\d+)?=([a-zA-Z0-9_-]{1,683})(?=&|$|[\s"'])/g)) {
      try {
        const bytes = Uint8Array.from(atob(m[1].replaceAll('-', '+').replaceAll('_', '/')), (x) =>
          x.charCodeAt(0),
        )
        if (scanSecrets(new TextDecoder().decode(bytes), false).masked) {
          const end = m.index + m[0].length
          ranges.push([end - m[1].length, end])
        }
      } catch {
        /* syntax is checked by checkURI */
      }
    }
  const first = ranges.length ? ranges.reduce((a, b) => (a[0] < b[0] ? a : b))[0] : 0
  return { ...redact(text, ranges), first }
}
export function metadata(line: string, num: number): Finding[] {
  let t = false,
    u = false,
    found = false
  for (const m of line.matchAll(
    /\b(?:t[13m2]|u(?:test)?1|zs1|ztestsapling1|tex(?:test)?1)[a-zA-Z0-9]{20,2048}\b/gi,
  )) {
    const a = decodeAddress(m[0])
    if (typeof a !== 'object') continue
    found = true
    t ||= a.kind === 'Transparent'
    u ||= a.kind === 'Unified'
  }
  if (t && u) return [{ code: 'ADDRESS_COEXPOSURE', line: num }]
  if (
    found ||
    /\b[\da-f]{64}\b|\b(?:memo|txid|token|email|address)["']?\s*[:=]\s*[^\s&,"}]+/i.test(line)
  )
    return [{ code: 'LOG_METADATA', line: num }]
  return []
}
