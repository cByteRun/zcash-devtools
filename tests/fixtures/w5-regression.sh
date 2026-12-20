# W5 · ZIP-321 duplicate amount regression on public Testnet fixtures
# Run from the ZecShield Guard repository root with Node 24+ and dependencies installed.
node --input-type=module <<'W5'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

const cases = [
  {
    name: 'Duplicate amount',
    uri: 'zcash:tmEZhbWHTpdKMw5it8YDspUXSMGQyFwovpU?amount=0.0005&amount=0.01',
    exit: 1,
    status: 'BLOCK',
    codes: ['INVALID_URI'],
  },
  {
    name: 'Wrong order amount',
    uri: 'zcash:tmEZhbWHTpdKMw5it8YDspUXSMGQyFwovpU?amount=0.01',
    exit: 1,
    status: 'BLOCK',
    codes: [],
    differences: ['amount'],
  },
  {
    name: 'Single amount',
    uri: 'zcash:tmEZhbWHTpdKMw5it8YDspUXSMGQyFwovpU?amount=0.0005',
    exit: 0,
    status: 'PASS',
    codes: [],
  },
]

for (const expected of cases) {
  const result = spawnSync(process.execPath, ['scripts/privacy-ci.mjs', '--strict', '--testnet', '--require-uri', '--expect-uri=tests/fixtures/checkout-order.txt'], {
    input: expected.uri,
    encoding: 'utf8',
  })
  if (result.error) throw result.error
  assert.equal(result.status, expected.exit, expected.name + ' exit code: ' + result.stderr)
  const { network, status, findings, order } = JSON.parse(result.stdout)
  assert.equal(network, 'test')
  assert.equal(status, expected.status)
  assert.deepEqual(findings.map(({ code }) => code), expected.codes)
  if (expected.differences) assert.deepEqual(order.mismatches, expected.differences)
  console.log(expected.name + ': ' + status + ' (exit ' + result.status + ')' +
    (expected.codes.length ? ' / ' + expected.codes.join(', ') : ''))
}
W5
