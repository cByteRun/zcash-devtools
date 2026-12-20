import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import QRCode from 'qrcode'
import zip321 from '../tests/fixtures/zip321-vectors.json' with { type: 'json' }
import zip320 from '../tests/fixtures/zip320-vectors.json' with { type: 'json' }

const [directory] = process.argv.slice(2)
if (!directory || process.argv.length !== 3) throw Error('Provide a directory for synthetic Testnet fixtures')

const test = zip321.test
const amount = 'amount=0.0005'
const cases = [
  { id: 'W1', uri: `zcash:${test}?${amount}`, expected: { recipient: test, zatoshis: 50000, memo: null } },
  { id: 'W2', uri: `zcash:?address=${test}&${amount}`, expected: { recipient: test, zatoshis: 50000, memo: null } },
  { id: 'W3', uri: `zcash:${zip321.sapling}?${amount}&memo=SGk`, expected: { recipient: zip321.sapling, zatoshis: 50000, memo: '4869' } },
  { id: 'W4', uri: `zcash:${zip320.synthetic.textest}?${amount}`, expected: { recipient: zip320.synthetic.textest, zatoshis: 50000, memo: null } },
  { id: 'W5', uri: `zcash:${test}?${amount}&amount=0.01`, expected: { reject: 'duplicate amount' } },
  { id: 'W6', uri: `zcash:${test}?${amount}&address.1=${zip321.sapling}&amount.1=0.0007&memo.1=SGk`, expected: [
    { recipient: test, zatoshis: 50000, memo: null },
    { recipient: zip321.sapling, zatoshis: 70000, memo: '4869' },
  ] },
  { id: 'W7', uri: `zcash:${test}?amount=0.01`, expected: { recipient: test, zatoshis: 1000000, memo: null, differsFrom: 'W1' } },
]
await mkdir(directory, { recursive: true })
await Promise.all(cases.map(async ({ id, uri }) => {
  await Promise.all([
    QRCode.toFile(join(directory, id + '.png'), uri, { width: 640, margin: 4 }),
    writeFile(join(directory, id + '.uri'), uri),
  ])
}))
await writeFile(join(directory, 'manifest.json'), JSON.stringify({ network: 'test', cases }, null, 2) + '\n')
