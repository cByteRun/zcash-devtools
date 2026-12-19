import { sha256 } from '@noble/hashes/sha256'
import { blake2b } from '@noble/hashes/blake2b'
import type { Network } from '../../shared/contracts.ts'
const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
export function base58check(str: string) {
  if (str.length > 60 || str.length < 26) return
  let value = 0n
  for (const char of str) {
    const digit = alphabet.indexOf(char)
    if (digit < 0) return
    value = value * 58n + BigInt(digit)
  }
  const bytes: number[] = []
  while (value) {
    bytes.unshift(Number(value % 256n))
    value >>= 8n
  }
  for (const c of str) {
    if (c !== '1') break
    bytes.unshift(0)
  }
  const data = Uint8Array.from(bytes.slice(0, -4))
  const hash = sha256(sha256(data))
  if (bytes.slice(-4).every((v, i) => v === hash[i])) return data
}
const charset = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l'
export function bech(address: string, modern: boolean) {
  if (address !== address.toLowerCase() && address !== address.toUpperCase()) return
  const s = address.toLowerCase(),
    i = s.lastIndexOf('1'),
    hrp = s.slice(0, i)
  const nums = [...s.slice(i + 1)].map((ch) => charset.indexOf(ch))
  if (i < 1 || nums.length < 7 || nums.includes(-1)) return
  let sum = 1
  const gen = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3]
  for (const n of [
    ...Array.from(hrp, (c) => c.charCodeAt(0) >> 5),
    0,
    ...Array.from(hrp, (c) => c.charCodeAt(0) & 31),
    ...nums,
  ]) {
    const top = sum >>> 25
    sum = ((sum & 0x1ffffff) << 5) ^ n
    for (let j = 0; j < 5; j++) if (top & (1 << j)) sum ^= gen[j]
  }
  if (sum !== (modern ? 0x2bc830a3 : 1)) return
  let acc = 0,
    bits = 0
  const out = []
  for (const n of nums.slice(0, -6)) {
    acc = (acc << 5) | n
    bits += 5
    if (bits >= 8) {
      bits -= 8
      out.push((acc >>> bits) & 255)
    }
  }
  if (bits >= 5 || acc & ((1 << bits) - 1)) return
  return { hrp, bytes: Uint8Array.from(out) }
}
// ZIP-316 structural decoding. No spending or key derivation.
const receiverTypes = ['Transparent P2PKH', 'Transparent P2SH', 'Sapling', 'Orchard'] as const
type Receiver = typeof receiverTypes[number]

function unified(hrp: string, bytes: Uint8Array): Receiver[] | false | undefined {
  if (bytes.length < 48) return false
  const size = Math.min(64, Math.floor(bytes.length / 2))
  const left = bytes.subarray(0, size),
    right = bytes.subarray(size)
  const enc = new TextEncoder()
  for (const round of [1, 0]) {
    const h = blake2b(right, {
      dkLen: size,
      personalization: enc.encode('UA_F4Jumble_H' + String.fromCharCode(round, 0, 0)),
    })
    for (let i = 0; i < size; i++) left[i] ^= h[i]
    for (let j = 0; j * 64 < right.length; j++) {
      const block = blake2b(left, {
        dkLen: 64,
        personalization: enc.encode('UA_F4Jumble_G' + String.fromCharCode(round, j & 255, j >> 8)),
      })
      for (let i = 0; i < 64 && j * 64 + i < right.length; i++) right[j * 64 + i] ^= block[i]
    }
  }
  if (bytes.slice(-16).some((b, i) => b !== (hrp.charCodeAt(i) || 0))) return false
  let last = -1
  const receivers: Receiver[] = []
  for (let i = 0; i < bytes.length - 16;) {
    const type = bytes[i++],
      length = bytes[i++]
    if (type > 3) return undefined
    if (
      type <= last ||
      (last === 0 && type === 1) ||
      length !== (type < 2 ? 20 : 43) ||
      i + length > bytes.length - 16
    )
      return false
    last = type
    receivers.push(receiverTypes[type])
    i += length
  }
  return last >= 2 ? receivers : false
}
type Decoded = { net: Network; kind: 'TEX' | 'Sapling' | 'Unified' | 'Transparent'; receivers: Receiver[] }
export function decodeAddress(s: string): Decoded | 'invalid' | 'unsupported' {
  if (s.length > 2048) return 'unsupported'
  if (/^(t1|t3|tm|t2)/.test(s)) {
    const b = base58check(s)
    if (b?.length !== 22) return 'invalid'
    const id = b[0] * 256 + b[1]
    if ([0x1cb8, 0x1cbd, 0x1d25, 0x1cba].includes(id))
      return {
        kind: 'Transparent',
        net: [0x1cb8, 0x1cbd].includes(id) ? 'main' : 'test',
        receivers: [[0x1cb8, 0x1d25].includes(id) ? 'Transparent P2PKH' : 'Transparent P2SH'],
      }
    return 'invalid'
  }
  const match = /^(tex|textest|zs|ztestsapling|u|utest)1/i.exec(s)
  if (!match) return 'unsupported'
  const hrp = match[1].toLowerCase(),
    kind = hrp.startsWith('tex') ? 'TEX' : hrp.startsWith('z') ? 'Sapling' : 'Unified'
  const decoded = bech(s, kind !== 'Sapling')
  if (!decoded || hrp !== decoded.hrp) return 'invalid'
  const receivers: Receiver[] | false | undefined =
    kind === 'Unified'
      ? unified(hrp, decoded.bytes)
      : decoded.bytes.length === (kind === 'TEX' ? 20 : 43) && [kind === 'TEX' ? 'Transparent P2PKH' : 'Sapling']
  return receivers === undefined
    ? 'unsupported'
    : receivers
      ? { net: hrp.includes('test') ? 'test' : 'main', kind, receivers }
      : 'invalid'
}
