// Exercise the exact inline worker embedded in the production HTML without a browser.
import ts from 'typescript'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { Worker } from 'node:worker_threads'
import { once } from 'node:events'
import { createHash } from 'node:crypto'
const html = fs.readFileSync('DevGuard.html', 'utf8')
assert(
  !/DEMO_NOT_A_REAL_KEY|Две проблемы|Пример без оплаты|OVERPAY_API_KEY|PAYMENT_API_KEY|RECEIPT_SIGNING_KEY|authorization_cents|api\/v1\/orders/.test(
    html,
  ),
)
assert(!/<(?:link|script)[^>]+(?:src|href)="(?:https?:|\/)/.test(html))
const js = html.split('<script type="module">')[1].split('</script>')[0]
const tree = ts.createSourceFile('bundle.js', js, ts.ScriptTarget.Latest)
let code
function visit(n) {
  if (
    ts.isStringLiteralLike(n) &&
    n.text.includes('self.onmessage') &&
    n.text.includes('SECRET_PATTERN')
  )
    code = n.text
  ts.forEachChild(n, visit)
}
visit(tree)
assert(code)
const thread = new Worker(
  `const {parentPort}=require('node:worker_threads');
global.self={postMessage:x=>parentPort.postMessage(x)};
global.fetch=()=>{throw Error('unexpected network request')};
${code}
parentPort.on("message",data=>self.onmessage({data}));`,
  { eval: true },
)
async function run(text, net = 'main') {
  const p = once(thread, 'message')
  thread.postMessage({ text, net })
  const [audit] = await p
  assert(audit)
  return audit
}
try {
  const corpus = fs.readFileSync('tests/fixtures/golden.json')
  const golden = JSON.parse(corpus)
  for (const row of golden) {
    const r = await run(row.text, row.network)
    assert.deepEqual(
      r.issues.map((i) => i.code),
      row.codes,
      row.id,
    )
  }
  const initial = await run(
    'INFO viewing_key=DEMO_MARKER\nuri=zcash:t1VmmGiyjVNeCjxDZzg7vZmd99WyzVby9yC?amount=1&amount=2',
  )
  assert(!initial.copy.includes('DEMO_MARKER'))
  assert.equal(initial.issues[0].code, 'SECRET_PATTERN')
  assert.equal((await run(initial.copy)).issues[0].code, 'INVALID_URI')
  const results = []
  for (const kb of [1, 64, 256]) {
    const text = 'INFO ' + 'x'.repeat(kb * 1024 - 5)
    const times = []
    for (let i = -5; i < 100; i++) {
      const start = performance.now()
      assert.equal((await run(text)).issues.length, 0)
      if (i >= 0) times.push(performance.now() - start)
    }
    results.push({ kb, samples: 100, p95Ms: +times.sort((a, b) => a - b)[94].toFixed(2) })
  }
  console.log(
    JSON.stringify(
      {
        scope: 'Node worker round trip, no browser rendering',
        node: process.version,
        matches: golden.length,
        corpusSha256: createHash('sha256').update(corpus).digest('hex'),
        sha256: createHash('sha256').update(html).digest('hex'),
        results,
      },
      null,
      2,
    ),
  )
} finally {
  await thread.terminate()
}
