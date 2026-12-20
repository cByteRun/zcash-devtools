import { openSync, readSync, closeSync } from 'node:fs'
import { PNG } from 'pngjs'
import { MAX } from '../src/engine/decide.ts'
import { inspectCheckoutQr, maxQrBytes, maxQrPixels } from '../src/engine/checkoutQr.ts'

function readLimited(fd, max) {
  const buffer = Buffer.alloc(max + 1)
  let size = 0
  while (size < buffer.length) {
    const count = readSync(fd, buffer, size, buffer.length - size)
    if (!count) break
    size += count
  }
  if (size > max) throw Error('size')
  return buffer.subarray(0, size)
}

let result = { status: 'UNKNOWN', reason: 'INVALID_ORDER' }
try {
  const [reference] = process.argv.slice(2)
  if (!reference || process.argv.length !== 3) throw Error('reference')
  const fd = openSync(reference, 'r')
  let expected
  try {
    expected = new TextDecoder('utf-8', { fatal: true }).decode(readLimited(fd, MAX))
  } finally {
    closeSync(fd)
  }
  result = { status: 'UNKNOWN', reason: 'UNREADABLE_QR' }
  const image = readLimited(0, maxQrBytes)
  // Bound the allocation before decoding the first PNG chunk.
  if (image.length < 24 || image.toString('ascii', 12, 16) !== 'IHDR' ||
      image.readUInt32BE(16) * image.readUInt32BE(20) > maxQrPixels) throw Error('png')
  const { width, height, data } = PNG.sync.read(image)
  const check = inspectCheckoutQr(new Uint8ClampedArray(data), width, height, expected)
  const { status, reason } = check
  result = { status, reason, ...("scan" in check ? { scan: check.scan, findings: check.findings, mismatches: check.mismatches } : {}) }
} catch {
  // Keep image bytes, payment terms, and file paths out of the release output.
}
console.log(JSON.stringify(result))
process.exitCode = { PASS: 0, BLOCK: 1, UNKNOWN: 2 }[result.status]
