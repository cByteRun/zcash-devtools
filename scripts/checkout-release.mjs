import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { MAX } from '../src/engine/decide.ts'

const [reference, separator, producer, ...args] = process.argv.slice(2)

function unknown(error) {
  console.log(JSON.stringify({ version: 1, status: 'UNKNOWN', error }))
  process.exitCode = 2
}

if (!reference || separator !== '--' || !producer) {
  unknown('INVALID_ARGUMENTS')
} else {
  const generated = spawnSync(producer, args, {
    stdio: ['ignore', 'pipe', 'ignore'],
    maxBuffer: MAX + 1,
    timeout: 30000,
    killSignal: 'SIGKILL',
  })
  if (generated.status !== 0 || generated.error) {
    unknown('GENERATOR_FAILED')
  } else {
    const check = spawnSync(process.execPath, [
      fileURLToPath(new URL('./privacy-ci.mjs', import.meta.url)),
      '--strict', '--testnet', '--require-uri', '--expect-uri=' + reference,
    ], { input: generated.stdout, stdio: ['pipe', 'inherit', 'ignore'] })
    if (check.status === null || check.error) unknown('CHECK_FAILED')
    else process.exitCode = check.status
  }
}
