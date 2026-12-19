#!/usr/bin/env node
import { closeSync, openSync, readSync } from 'node:fs'
import { comparePaymentOrder, inspectPayment, singlePaymentURI } from '../src/engine/sdk.ts'
import { MAX } from '../src/engine/decide.ts'
const args = process.argv.slice(2)
const expectedOption = args.filter((arg) => arg.startsWith('--expect-uri='))
function readReference(path) {
  const fd = openSync(path, 'r')
  try {
    const bytes = Buffer.alloc(MAX + 1)
    let size = 0
    while (size < bytes.length) {
      const count = readSync(fd, bytes, size, bytes.length - size)
      if (count === 0) break
      size += count
    }
    if (size > MAX) return null
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size))
  } finally {
    closeSync(fd)
  }
}
if (args.length === 1 && args[0] === '--help') {
  console.log(
    'node scripts/privacy-ci.mjs [--testnet] [--strict] [--require-uri] [--expect-uri=order.uri] < input\n0 pass or allowed warning, 1 blocked or strict warning, 2 unknown or invalid input',
  )
} else {
  try {
    if (process.stdin.isTTY || expectedOption.length > 1 ||
      args.some((arg) => !['--strict', '--testnet', '--require-uri', ...expectedOption].includes(arg)) ||
      (expectedOption.length && (!args.includes('--strict') || !args.includes('--require-uri')))) throw Error()
    const chunks = []
    let size = 0
    for await (const chunk of process.stdin) {
      size += chunk.length
      if (size > MAX) throw Error()
      chunks.push(chunk)
    }
    const text = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))
    if (args.includes('--require-uri') && !singlePaymentURI(text.trim())) {
      console.log(JSON.stringify({ version: 1, status: 'UNKNOWN', error: 'EXPECTED_URI' }))
      process.exitCode = 2
    } else {
      const result = inspectPayment(text, args.includes('--testnet') ? 'test' : 'main')
      if (result.status === 'PASS' && expectedOption.length) {
        let mismatches = null
        try {
          const reference = readReference(expectedOption[0].slice('--expect-uri='.length))
          if (reference !== null) mismatches = comparePaymentOrder(text, reference, result.network)
        } catch {}
        if (!mismatches) {
          console.log(JSON.stringify({ ...result, status: 'UNKNOWN', error: 'EXPECTED_ORDER' }))
          process.exitCode = 2
        } else {
          console.log(JSON.stringify({
            ...result,
            status: mismatches.length ? 'BLOCK' : 'PASS',
            order: { mismatches },
          }))
          process.exitCode = mismatches.length ? 1 : 0
        }
      } else {
        console.log(JSON.stringify(result))
        process.exitCode =
          result.status === 'UNKNOWN'
            ? 2
            : result.status === 'BLOCK' || (result.status === 'WARN' && args.includes('--strict'))
              ? 1
              : 0
      }
    }
  } catch {
    console.log(JSON.stringify({ version: 1, status: 'UNKNOWN', error: 'INVALID_INPUT' }))
    process.exitCode = 2
  }
}
