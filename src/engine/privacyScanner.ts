import { sha256 } from '@noble/hashes/sha256'
import { wordlist } from '@scure/bip39/wordlists/english.js'
import { base58check, bech, decodeAddress } from './address.ts'
import { mask, redact, type Range } from './localMasker.ts'
import type { Finding } from '../../shared/contracts.ts'

export function entropy(s: string) {
  const bytes = new TextEncoder().encode(s),
    counts = new Uint32Array(256)
  for (const b of bytes) counts[b]++
  return counts.reduce((h, n) => (n ? h - (n / bytes.length) * Math.log2(n / bytes.length) : h), 0)
}
export const secretPrefix =
  /\b(?:secret-extended-key-(?:main|test)|zxviews(?:test)?|u(?:fvk|ivk)(?:test)?|secret-spending-key-(?:main|test))[a-z0-9_-]{4,}|\buview(?:test)?1[a-z0-9]{4,}|\b[xt]prv[a-z0-9]{29,}/gi
const zgoSession = /\bZGO(?::|%3a){2}([\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12})(?=$|%20|[\s"',}&<>])/gi
const mnemonicWords = new Map(wordlist.map((word, index) => [word, index]))
const mnemonicLengths = [24, 21, 18, 15, 12]
const mnemonicSeparator = /^(?:(?:\s|\\[nrt]|\\u00(?:09|0a|0d|20))+|["']\s*,\s*["'])$/i
const authorizationField = /(?:^|[^\w-])(?:http_)?(?:proxy[-_])?authorization(?:(?:"|')?[ \t]*[:=][ \t]*|["'][ \t]*,[ \t]*(?=["']))/gi
const quotedHeader = String.raw`(?:"(?:[^"\\\r\n]|\\[^\r\n])*"|'(?:[^'\\\r\n]|\\[^\r\n])*')`
const authorizationValues = new RegExp(String.raw`\[\s*${quotedHeader}(?:\s*,\s*${quotedHeader})*\s*\]`, 'y')
const quotedAuthorization = new RegExp(quotedHeader, 'y')
const authorizationScheme = /(?:bearer|basic)(?:[ \t]|\\t|\\u00(?:09|20))+/iy
const bareCredential = /(?:[a-z0-9._~+/=-]|\\\/|\\u[\da-f]{4})+/iy
const jsonString = /"(?:[^"\\\x00-\x1f]|\\(?:["\\/bfnrt]|u[\da-fA-F]{4}))*"/.source
const harToken = new RegExp('(' + jsonString + ')(?:\\s*:\\s*(' + jsonString + '))?|[{}]', 'g')
const harAuthorization = /^(?:proxy-)?authorization$/i

function harValues(text: string) {
  const headers: { start: number; quoted: string }[] = []
  const objects: { authorization: boolean; values: typeof headers }[] = []
  for (const token of text.matchAll(harToken)) {
    if (token[0] === '{') {
      objects.push({ authorization: false, values: [] })
      continue
    }
    if (token[0] === '}') {
      const object = objects.pop()
      if (object?.authorization) for (const value of object.values) headers.push(value)
      continue
    }
    const object = objects.at(-1)
    const [whole, key, quoted] = token
    if (!object || !quoted) continue
    switch (JSON.parse(key)) {
      case 'name':
        object.authorization ||= harAuthorization.test(JSON.parse(quoted))
        break
      case 'value':
        object.values.push({ start: token.index + whole.length - quoted.length, quoted })
        break
    }
  }
  for (const object of objects) {
    if (object.authorization) for (const value of object.values) headers.push(value)
  }
  return headers
}

function mnemonicRanges(text: string): Range[] {
  const ranges: Range[] = []
  let words: { start: number; index: number }[] = []
  let end = 0
  for (const match of text.matchAll(/\\(?:[nrt]|u00(?:09|0a|0d|20))|(?:\b|(?<=\\[nrt]|\\u00(?:09|0a|0d|20)))[a-z]+\b/gi)) {
    if (match[0].startsWith('\\')) continue
    if (match.index > end && !mnemonicSeparator.test(text.slice(end, match.index))) words = []
    end = match.index + match[0].length
    const index = mnemonicWords.get(match[0].toLowerCase())
    if (index === undefined) {
      words = []
      continue
    }
    words.push({ start: match.index, index })
    if (words.length > 24) words.shift()
    for (const length of mnemonicLengths) {
      if (words.length < length) continue
      const candidate = words.slice(-length)
      const checksumBits = length / 3
      const entropy = new Uint8Array(checksumBits * 4)
      let bit = 0
      for (const word of candidate) {
        for (let shift = 10; shift >= 0 && bit < entropy.length * 8; shift--, bit++) {
          entropy[bit >>> 3] |= ((word.index >>> shift) & 1) << (7 - (bit & 7))
        }
      }
      const mask = (1 << checksumBits) - 1
      if ((sha256(entropy)[0] >>> (8 - checksumBits)) === (index & mask)) {
        ranges.push([candidate[0].start, end])
        break
      }
    }
  }
  return ranges
}

function authorizationRanges(text: string): Range[] {
  const ranges: Range[] = []
  function addQuoted(start: number, quoted: string) {
    const end = start + quoted.length - 1
    authorizationScheme.lastIndex = start + 1
    if (authorizationScheme.test(text)) {
      const credential = authorizationScheme.lastIndex
      const value = text.slice(credential, end).trimEnd()
      if (value && value !== mask) ranges.push([credential, credential + value.length])
    } else if (quoted[0] === '"' && quoted.includes('\\')) {
      // Preserve the JSON quotes when the scheme itself occupies escaped source characters.
      try {
        const decoded = /^(?:bearer|basic)[ \t]+(.+)$/is.exec(JSON.parse(quoted))
        if (decoded && decoded[1].trim() && decoded[1].trim() !== mask) ranges.push([start + 1, end])
      } catch {
        // The regular header matching also handles non-JSON log records.
      }
    }
  }
  if (/"name"\s*:|\\u[\da-f]{4}/i.test(text)) {
    for (const { start, quoted } of harValues(text)) addQuoted(start, quoted)
  }
  for (const field of text.matchAll(authorizationField)) {
    const start = field.index + field[0].length
    if (text[start] === '[') {
      authorizationValues.lastIndex = start
      const values = authorizationValues.exec(text)
      if (values) {
        for (const value of values[0].matchAll(new RegExp(quotedHeader, 'g'))) {
          addQuoted(start + value.index, value[0])
        }
      }
    } else if (text[start] === '"' || text[start] === "'") {
      quotedAuthorization.lastIndex = start
      const quoted = quotedAuthorization.exec(text)
      if (quoted) addQuoted(start, quoted[0])
      else {
        authorizationScheme.lastIndex = start + 1
        if (authorizationScheme.test(text)) {
          const end = text.indexOf('\n', start)
          ranges.push([start, end === -1 ? text.length : end])
        }
      }
    } else {
      authorizationScheme.lastIndex = start
      if (!authorizationScheme.test(text)) continue
      bareCredential.lastIndex = authorizationScheme.lastIndex
      const credential = bareCredential.exec(text)
      if (credential) ranges.push([credential.index, bareCredential.lastIndex])
    }
  }
  return ranges
}

export function scanSecrets(text: string) {
  return inspectSecrets(text, true, true)
}

function inspectSecrets(text: string, inspectMemo: boolean, inspectEscapes: boolean) {
  const ranges = [...mnemonicRanges(text), ...authorizationRanges(text)]
  const evidence = new Set<string>()
  for (const m of text.matchAll(secretPrefix)) {
    ranges.push([m.index, m.index + m[0].length])
    const prefix = /^(uview(?:test)?|uivk(?:test)?|zxviews(?:test)?|secret-extended-key-(?:main|test))1/i.exec(m[0])
    if (!prefix) continue
    const hrp = prefix[1].toLowerCase()
    const encoding = hrp.startsWith('u') ? 'Bech32m' : 'Bech32'
    const decoded = m[0].length <= 4096 && bech(m[0], encoding === 'Bech32m')
    evidence.add(hrp + ' · ' + encoding + (decoded && decoded.hrp === hrp ? ' checksum matched' : ' pattern only'))
  }
  for (const m of text.matchAll(/\b(?:seed|mnemonic|ufvk|spending[_-]?key)\b[ \t]+([a-z0-9+/_=-]{33,})/gi)) {
    if (entropy(m[1]) <= 4.2) continue
    const end = m.index + m[0].length
    ranges.push([end - m[1].length, end])
    evidence.add('High entropy near a secret marker')
  }
  for (const m of text.matchAll(zgoSession)) {
    const end = m.index + m[0].length
    ranges.push([end - m[1].length, end])
  }
  const scalar = String.raw`(?:(?<quoted>"(?:[^"\\\r\n]|\\[^\r\n])*"|'(?:[^'\\\r\n]|\\[^\r\n])*')|(?<bare>[^\n,}]+))`
  const named = new RegExp(String.raw`(?:^|[^\w-])(?:[\w-]{0,128}[_-])?(?:viewing[_-]?key|spending[_-]?key|private[_-]?key|secret[_-]?key|seed(?:[_-]?phrase)?|mnemonic|wif|ufvk|uivk|uview|api[_-]?key)["']?\s*[:=]\s*` + scalar, 'gi')
  const compose = new RegExp(String.raw`^[ \t]*(?:(?:export|-)[ \t]+)?VK[ \t]*[:=][ \t]*` + scalar, 'gm')
  for (const pattern of [named, compose]) {
    for (const m of text.matchAll(pattern)) {
      const quoted = m.groups?.quoted
      const captured = quoted ?? m.groups!.bare
      const value = quoted ? quoted.slice(1, -1) : captured.trim()
      // Without a complete string or a bounded scalar, the rest of the field may be sensitive.
      if (value !== mask && !quoted && (/^['"[{]/.test(value) || value.includes('\\'))) {
        ranges.push([0, text.length])
        break
      }
      if (!value || value === mask) continue
      const start = m.index + m[0].length - captured.length + (quoted ? 1 : captured.indexOf(value))
      ranges.push([start, start + value.length])
    }
  }
  for (const m of text.matchAll(/\b[5KL9c][1-9A-HJ-NP-Za-km-z]{50,51}\b/g)) {
    const b = base58check(m[0])
    if (b && [128, 239].includes(b[0]) && (b.length === 33 || (b.length === 34 && b[33] === 1)))
      ranges.push([m.index, m.index + m[0].length])
  }
  // A directly encoded secret in a memo is still visible to anyone with the URI.
  if (inspectMemo)
    for (const m of text.matchAll(/[?&]memo(?:\.\d+)?=([a-zA-Z0-9_-]{1,683})(?=&|$|[\s"'])/g)) {
      try {
        const bytes = Uint8Array.from(atob(m[1].replaceAll('-', '+').replaceAll('_', '/')), (x) =>
          x.charCodeAt(0),
        )
        if (inspectSecrets(new TextDecoder().decode(bytes), false, true).masked) {
          const end = m.index + m[0].length
          ranges.push([end - m[1].length, end])
        }
      } catch {
        /* syntax is checked by checkURI */
      }
    }
  if (inspectEscapes && /\\"|\\u[0-9a-f]{4}|%[0-9a-f]{2}/i.test(text)) {
    // Check only the remainder. Escapes in unrelated fields must not discard a bounded copy.
    const copy = redact(text, ranges).copy
    const decoded = copy
      .replace(/\\"/g, '"')
      .replace(/\\u([0-9a-f]{4})/gi, (_, v) => String.fromCharCode(parseInt(v, 16)))
      .replace(/%([0-9a-f]{2})/gi, (_, v) => String.fromCharCode(parseInt(v, 16)))
    if (decoded !== copy && inspectSecrets(decoded, inspectMemo, false).masked)
      ranges.push([0, text.length])
  }
  const first = ranges.length ? ranges.reduce((a, b) => (a[0] < b[0] ? a : b))[0] : 0
  return { ...redact(text, ranges), first, evidence: [...evidence] }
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
  const findings: Finding[] = []
  if (t && u) findings.push({ code: 'ADDRESS_COEXPOSURE', line: num })
  if (/\bCommitTransaction:.*\b[\da-f]{64}\b|\b(?:Scan tx id|txid)["']?\s*[:=]\s*["']?[\da-f]{64}\b/i.test(line))
    findings.push({ code: 'LOG_METADATA', line: num, detail: 'Review the transaction ID before sharing' })
  if (/\b(?:client[_-]?ip|remote[_-]?addr|block[_-]?range|start[_-]?height|end[_-]?height)["']?\s*[:=]\s*["']?[\da-f:[\]]/i.test(line))
    findings.push({ code: 'LOG_METADATA', line: num, detail: 'Review client network and block-range fields before sharing' })
  if (/\b(?:GetBlockRange|GetLatestBlock)\b/i.test(line) &&
    /\b(?:client[_-]?ip|remote[_-]?addr|x-forwarded-for|x-real-ip)["']?\s*[:=]\s*["']?[\da-f:[\]]/i.test(line) &&
    /\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/i.test(line))
    findings.push({ code: 'LOG_METADATA', line: num, detail: 'Review the client network and RPC timestamp recorded together' })
  if (/\b(?:paid[_-]?at|payment[_-]?time|payment[_-]?amount)["']?\s*[:=]\s*["']?\d/i.test(line))
    findings.push({ code: 'LOG_METADATA', line: num, detail: 'Review payment timing and amount fields before sharing' })
  if (/\b(?:order[_-]?(?:id|ref)|invoice[_-]?id)["']?\s*[:=]\s*["']?[^\s&,"'}]+|[?&]label(?:\.\d+)?=[^\s&"']+/i.test(line))
    findings.push({ code: 'LOG_METADATA', line: num, detail: 'Review order references and payment labels before sharing' })
  if (/(?:^|[^\w-])fly-request-id["']?\s*[:=]\s*["']?[a-z0-9][a-z0-9_-]*/i.test(line))
    findings.push({ code: 'LOG_METADATA', line: num, detail: 'Review gateway request IDs before sharing' })
  const invoiceKey = /\bDETAIL:\s*Key\s*\("Address",\s*"PaymentMethodId"\)\s*=\s*\(([a-z0-9]{20,2048}),\s*(ZEC|BTC)-CHAIN\)\s*already exists\b/i.exec(line)
  if (invoiceKey && (typeof decodeAddress(invoiceKey[1]) === 'object' ||
    (invoiceKey[2].toUpperCase() === 'BTC' && /^[\da-f]{40}$/i.test(invoiceKey[1]))))
    findings.push({ code: 'LOG_METADATA', line: num, detail: 'Review the invoice database address before sharing' })
  if (findings.length) return findings
  if (
    found ||
    /\b[\da-f]{64}\b|\b(?:memo|txid|token|email|address)["']?\s*[:=]\s*[^\s&,"}]+/i.test(line)
  )
    return [{ code: 'LOG_METADATA', line: num }]
  return []
}
