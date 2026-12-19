#!/usr/bin/env node
import { inspectPayment } from '../src/engine/sdk.ts'
import { MAX } from '../src/engine/decide.ts'
const args = process.argv.slice(2)
if (args.length === 1 && args[0] === '--help') {
  console.log(
    'node scripts/privacy-ci.mjs [--testnet] [--strict] < input\n0 pass or allowed warning, 1 blocked or strict warning, 2 unknown or invalid input',
  )
} else {
  try {
    if (process.stdin.isTTY || args.some((v) => !['--strict', '--testnet'].includes(v))) throw Error()
    const chunks = []
    let size = 0
    for await (const chunk of process.stdin) {
      size += chunk.length
      if (size > MAX) throw Error()
      chunks.push(chunk)
    }
    const text = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))
    const result = inspectPayment(text, args.includes('--testnet') ? 'test' : 'main')
    console.log(JSON.stringify(result))
    process.exitCode =
      result.status === 'UNKNOWN'
        ? 2
        : result.status === 'BLOCK' || (result.status === 'WARN' && args.includes('--strict'))
          ? 1
          : 0
  } catch {
    console.log(JSON.stringify({ version: 1, status: 'UNKNOWN', error: 'INVALID_INPUT' }))
    process.exitCode = 2
  }
}
