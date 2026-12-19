import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const recipient = 'tmEZhbWHTpdKMw5it8YDspUXSMGQyFwovpU'
const tasks = {
  A: { key: 'viewing_key', amounts: ['0.0005', '0.005'], intended: '0.0005' },
  B: { key: 'spending_key', amounts: ['0.008', '0.0008'], intended: '0.0008' },
}
const [action, id, directory, command, ...args] = process.argv.slice(2)
const task = Object.hasOwn(tasks, id) ? tasks[id] : undefined
const link = (values) => 'zcash:' + recipient + '?' + values.map((value) => 'amount=' + value).join('&')
const diagnostic = 'WARN checkout rejected payment request'
const metadata = {
  transaction: /(?:CommitTransaction:|\btxid\s*[:=])\s*["']?[a-f0-9]{64}\b/i,
  network: /\b(?:client_ip|start_height|end_height)\s*[:=]/i,
  payment: /\b(?:paid_at|payment_amount)\s*[:=]/i,
}

function ticketFields(id) {
  return {
    txid: (id === 'A' ? 'a1' : 'b2').repeat(32),
    ip: id === 'A' ? '192.0.2.17' : '198.51.100.23',
    startHeight: id === 'A' ? '3123400' : '3134500',
    endHeight: id === 'A' ? '3123410' : '3134510',
    timestamp: id === 'A' ? '2026-12-19T10:15:00Z' : '2026-12-19T11:20:00Z',
  }
}


if (action === 'inspect' && id && directory === undefined) {
  // Editor + local search + duplicate-preserving parser baseline. Emit no values.
  const text = readFileSync(id, 'utf8')
  const findings = text.trim().split(/\r?\n/).flatMap((line, index) => {
    const codes = []
    if (/\b(?:viewing_key|spending_key)\s*=\s*(?!\[REDACTED_ZEC_KEY\])\S+/i.test(line)) codes.push('SECRET_FIELD')
    if (/\b(?:order_ref|label)=/i.test(line)) codes.push('ORDER_METADATA')
    for (const [category, pattern] of Object.entries(metadata)) {
      if (pattern.test(line)) codes.push(category.toUpperCase() + '_METADATA')
    }
    for (const match of line.matchAll(/zcash:[^\s"'<>]+/gi)) {
      const uri = new URL(match[0])
      for (const field of ['address', 'amount', 'memo']) {
        if (uri.searchParams.getAll(field).length > 1) codes.push('DUPLICATE_' + field.toUpperCase())
      }
    }
    return codes.map((code) => ({ line: index + 1, code }))
  })
  console.log(JSON.stringify(findings))
  process.exitCode = findings.length ? 1 : 0
} else if (task && directory && action === 'prepare') {
  const secret = 'FIXTURE_ONLY_STUDY_' + id
  const reference = 'SYNTHETIC_ORDER_' + id
  const fields = ticketFields(id)
  const log = [
    task.key + '=' + secret,
    'INFO order_ref=' + reference + ' uri=' + link(task.amounts) + '&label=' + reference,
    'DEBUG CommitTransaction: ' + fields.txid,
    'INFO GetBlockRange client_ip=' + fields.ip + ' start_height=' + fields.startHeight +
      ' end_height=' + fields.endHeight,
    'INFO paid_at=' + fields.timestamp + ' payment_amount=' + task.intended,
    diagnostic,
    '',
  ].join('\n')
  writeFileSync(join(directory, 'support.log'), log, { flag: 'wx' })
  writeFileSync(join(directory, 'order.uri'), link([task.intended]) + '\n', { flag: 'wx' })
} else if (task && directory && command && action === 'score') {
  const artifact = readFileSync(join(directory, 'public.log'), 'utf8')
  const corrected = readFileSync(join(directory, 'payment.uri'), 'utf8').trim()
  const publicLinks = artifact.match(/zcash:[^\s"'<>]+/gi) ?? []
  const order = new URL(link([task.intended]))
  const actual = URL.parse(corrected)
  const amounts = actual?.searchParams.getAll('amount') ?? []
  const decimal = /^(\d+)(?:\.(\d{1,8}))?$/.exec(amounts[0] ?? '')
  const zatoshis = decimal ? BigInt(decimal[1]) * 100000000n + BigInt((decimal[2] ?? '').padEnd(8, '0')) : null
  const expectedZatoshis = BigInt(task.intended.slice(2).padEnd(8, '0'))
  const fields = ticketFields(id)
  const report = {
    transactionRemoved: !artifact.toLowerCase().includes(fields.txid),
    networkRemoved: ![fields.ip, fields.startHeight, fields.endHeight].some((value) => artifact.includes(value)),
    paymentContextRemoved: !artifact.includes(fields.timestamp) &&
      !/\bpayment_amount\s*[:=]\s*["']?\d/i.test(artifact),
    diagnosticPreserved: artifact.split(/\r?\n/).includes(diagnostic),
    secretRemoved: !artifact.includes('FIXTURE_ONLY_'),
    orderReferenceRemoved: !/SYNTHETIC_ORDER_|\b(?:order_ref|label)=/i.test(artifact),
    reproducerPreserved: publicLinks.length === 1 && publicLinks[0] === link(task.amounts),
    correctionShape: actual?.protocol === 'zcash:' && !/[\s#]/.test(corrected) &&
      [...actual.searchParams.keys()].every((field) => field === 'amount'),
    correctRecipient: actual?.pathname === recipient,
    correctAmount: amounts.length === 1 && zatoshis === expectedZatoshis,
    memoAbsent: actual !== null && !actual.searchParams.has('memo'),
  }
  const mutations = [
    ['control', order.href, 0],
    ['duplicate', link(task.amounts), 1],
    ['wrongAmount', link(task.amounts.filter((value) => value !== task.intended)), 1],
    ['missingOutput', '', 1],
  ]
  const regression = Object.fromEntries(mutations.map(([name, input, rejected]) => {
    const result = spawnSync(command, args, { input, timeout: 10000, stdio: ['pipe', 'ignore', 'ignore'] })
    // The participant checker accepts with 0 and rejects with 1 or 2.
    return [name, rejected ? [1, 2].includes(result.status) : result.status === 0]
  }))
  const pass = Object.values(report).every(Boolean) && Object.values(regression).every(Boolean)
  const amountError = amounts.length === 1 && zatoshis !== null
    ? (zatoshis >= expectedZatoshis ? zatoshis - expectedZatoshis : expectedZatoshis - zatoshis).toString()
    : null
  const leakedCategories = [
    report.secretRemoved, report.orderReferenceRemoved, report.transactionRemoved,
    report.networkRemoved, report.paymentContextRemoved,
  ].filter((removed) => !removed).length
  console.log(JSON.stringify({ task: id, report, regression, leakedCategories, amountErrorZatoshis: amountError, pass }))
  process.exitCode = pass ? 0 : 1
} else if (action === 'guard' && directory === undefined && id) {
  const cli = fileURLToPath(new URL('../../scripts/privacy-ci.mjs', import.meta.url))
  const result = spawnSync(process.execPath, [
    cli, '--strict', '--testnet', '--require-uri', '--expect-uri=' + resolve(id),
  ], { stdio: 'inherit' })
  process.exitCode = result.status ?? 3
} else {
  console.error('Usage: checkout.mjs prepare A|B DIRECTORY | inspect FILE | score A|B DIRECTORY COMMAND [ARGS...] | guard ORDER_URI')
  process.exitCode = 3
}
