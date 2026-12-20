import { useState } from 'react'
import { ChevronRight, FileText, Wallet, Code2, Server, Download } from 'lucide-react'
import type { Audit, Network } from '../../shared/contracts'
import { decodeAddress } from '../engine/address'
import observations from '../engine/walletObservations.json'
import { test as recipient } from '../../tests/fixtures/zip321-vectors.json' with { type: 'json' }
import regression from '../../tests/fixtures/w5-regression.sh?raw'
import c from '../App.module.css'

// Construct support output from fixed vocabulary. Never pass through arbitrary log values.
export function supportLog(audit: Audit) {
  const aliases = new Map<string, string>()
  function alias(category: string, value: string) {
    const key = category + ':' + value
    if (!aliases.has(key)) aliases.set(key, '[REDACTED_' + category + '_' + (aliases.size + 1) + ']')
    return aliases.get(key)!
  }
  return audit.copy.split('\n').map((row, index) => {
    const fields = [String(index + 1)]
    const event = /\b(GetTransaction|GetTreeState|GetLatestBlock|GetBlockRange|lightwalletd|ERROR|WARN|INFO)\b/.exec(row)
    if (event) fields.push(event[0])
    for (const match of row.matchAll(/\[REDACTED_ZEC_KEY\]/g)) {
      const category = /(?:viewing_key|ufvk|uview)["']?\s*[:=]\s*["']?$/i.test(row.slice(Math.max(0, match.index - 32), match.index)) ? 'UFVK' : 'KEY'
      fields.push(alias(category, index + '-' + match.index))
    }
    const ip = /\b(?:client[_-]?ip|ip|remote[_-]?addr|x-forwarded-for|x-real-ip)["']?\s*[:=]\s*["']?([\da-f:.]+)/i.exec(row)
    if (ip) fields.push(alias('IP', ip[1]))
    if (/\b(?:memo|email|name|phone|order_id)\b/i.test(row)) fields.push('[REDACTED_PERSONAL_DATA]')
    if (/\btxid\b|\b[a-f0-9]{64}\b/i.test(row)) fields.push('[REDACTED_TXID]')
    if (/zcash:/i.test(row)) fields.push('[REDACTED_URI]')
    if (fields.length === 1) fields.push('[REDACTED_RECORD]')
    return fields.join(' ')
  }).join('\n')
}

function download(value: string, filename = 'guard-support.txt') {
  const url = URL.createObjectURL(new Blob([value], { type: 'text/plain' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function WalletMatrix({ uri, net }: { uri: string; net: Network }) {
  const [observed, setObserved] = useState<Record<string, string>>({})
  const [testing, setTesting] = useState(false)
  const [path, query] = uri.replace(/^zcash:/i, '').split('?')
  const params = new URLSearchParams(query)
  const needs = /^zcash:/i.test(uri) ? ['ZIP-321'] : []
  const recipientTypes = new Set<string>()
  for (const value of [path, ...Array.from(params.entries())
    .filter(([key]) => /^address(?:\.[1-9]\d*)?$/.test(key)).map(([, value]) => value)]) {
    const decoded = decodeAddress(value)
    if (typeof decoded === 'object') recipientTypes.add(decoded.kind)
  }
  needs.push(...recipientTypes)
  if (recipientTypes.has('TEX')) needs.push('transparent inputs (ZIP-320)')
  if ([...params.keys()].some(key => /^memo(?:\.|$)/.test(key))) needs.push('memo')
  if ([...params.keys()].some(key => /^address\./.test(key))) needs.push('multiple recipients')
  const sample = 'zcash:' + recipient + '?amount=0.0005'
  const control = net === 'test' && uri === sample
  const duplicate = net === 'test' && uri === sample + '&amount=0.01'
  const published = control || duplicate ? observations.duplicateAmount.wallets : []
  const rows = [
    ...published.map(record => ({
      name: record.name,
      outcome: record.version + ' · Linux x86-64 · ' + record.path + ' · ' + (control ? record.controlResult : record.result),
    })),
    ...Object.entries(observed).map(([name, outcome]) => ({ name, outcome })),
  ]
  return <details>
    <summary><span><Wallet /></span><div>Wallet import coverage<small>Review observed imports for this request</small></div><ChevronRight /></summary>
    {needs.length > 0 && <p>Requirements · {needs.join(' · ')}</p>}
    {rows.length > 0 ? <table className={c.matrix}>
      <thead><tr><th>Wallet</th><th>Import evidence for this request</th></tr></thead>
      <tbody>{rows.map(({ name, outcome }) => <tr key={name + outcome}><th>{name}</th><td>{outcome}</td></tr>)}</tbody>
    </table> : <p>No recorded wallet imports for this request.</p>}
    {!testing && <button type="button" className={c.secondary} onClick={() => setTesting(true)}>Record a wallet import</button>}
    {testing && <form className={c.risk} onSubmit={event => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      const name = String(fields.get('wallet')).trim()
      const version = String(fields.get('version')).trim()
      const platform = String(fields.get('platform')).trim()
      if (!name || !version || !platform) return
      const outcome = String(fields.get('outcome'))
      setObserved(previous => ({
        ...previous,
        [name]: 'Your test · ' + version + ' · ' + platform + ' · ' + fields.get('route') + ' · ' + outcome,
      }))
      setTesting(false)
    }}>
      <p>Open this request on {net === 'test' ? 'Testnet' : 'Mainnet'}. Compare the recipient, amount and memo shown by the wallet. Stop before signing.</p>
      <label>Wallet name <input name="wallet" required maxLength={64} /></label>
      <label>Wallet version <input name="version" required maxLength={64} /></label>
      <label>Platform <input name="platform" required maxLength={64} /></label>
      <label>Import method <select name="route"><option>Payment link</option><option>QR scan</option><option>Paste</option></select></label>
      <label>Observed result <select name="outcome"><option>Fields match</option><option>Fields differ</option><option>Import rejected</option></select></label>
      <button className={c.secondary}>Save for this check</button>
      <button type="button" className={c.link} onClick={() => setTesting(false)}>Cancel</button>
    </form>}
    {published.length > 0 && <p>Published imports were observed on {observations.duplicateAmount.date}.</p>}
  </details>
}

export function IncidentReview({ audit, net, openNetwork, openReport, offline, networkIsPrimary }: {
  audit: Audit; net: Network; openNetwork: () => void; openReport: () => void
  offline: boolean; networkIsPrimary: boolean
}) {
  const [preview, setPreview] = useState<string>()
  const incident = audit.incident
  if (!incident) return null
  const { score, link, pool, memo, evidence, outage } = incident
  const invalidMemo = audit.issues.some(issue => issue.code === 'INVALID_MEMO')
  const tex = audit.issues.some(issue => issue.code === 'TRANSPARENT_INPUTS_REQUIRED')
  const links = audit.copy.match(/zcash:[^\s"'<>}\]]+/gi)
  const uri = links?.length === 1 ? links[0] : undefined
  const isLog = audit.kind === 'Log'
  const loggingFix = isLog && (!!audit.masked || !!memo || !!link)
  const duplicateAmount = audit.issues.some(issue => issue.code === 'INVALID_URI' && issue.detail === 'Duplicate amount')
  const report = audit.issues.length > 0 && !offline
  return <div className={c.reviewActions}>
    {isLog && <details>
      <summary><span><FileText /></span><div>Export a support log<small>Keep line numbers and known event labels</small></div><ChevronRight /></summary>
      <p>The export drops original log values. Review the file before attaching it to a ticket.</p>
      <div className={c.actionButtons}>
        <button type="button" className={c.secondary} onClick={() => download(preview ?? supportLog(audit))}>
          Download sanitized log <Download size={16} />
        </button>
        <button type="button" className={c.link} aria-expanded={preview !== undefined}
          onClick={() => setPreview(preview === undefined ? supportLog(audit) : undefined)}>
          {preview === undefined ? 'Preview sanitized log' : 'Hide export'}
        </button>
      </div>
      {preview !== undefined && <pre>{preview}</pre>}
      {duplicateAmount && <>
        <h4>Reproduce the duplicate amount publicly</h4>
        <p>Use a synthetic Testnet example in your ticket. The download uses built-in values only.</p>
        <div className={c.actionButtons}>
          <button type="button" className={c.secondary} onClick={() => download(
            'WARN checkout rejected a duplicate amount\nzcash:' + recipient + '?amount=0.0005&amount=0.01\n',
            'guard-checkout-reproducer.txt',
          )}>Download synthetic reproducer</button>
          <button type="button" className={c.secondary} onClick={() => download(regression, 'guard-w5-regression.sh')}>
            Download regression script
          </button>
        </div>
        <p>From the Guard repository root, run the downloaded script with Bash. It checks the duplicate, a valid link with the wrong order amount, and the corrected control.</p>
        <pre>bash /path/to/guard-w5-regression.sh</pre>
      </>}
    </details>}
    {uri && !audit.masked && <WalletMatrix key={net + uri} uri={uri} net={net} />}
    {(loggingFix || invalidMemo || duplicateAmount) && <details>
      <summary><span><Code2 /></span><div>Get a fix<small>Copy a free code example and recheck</small></div><ChevronRight /></summary>
      {loggingFix && <>
        <h4>Fix request logging in Express</h4>
        <p>Replace the raw request and stack dump with a fixed event and status code.</p>
        <pre>{'res.once("finish", () => {\n  logger.info({ event: "checkout", status: res.statusCode })\n})'}</pre>
      </>}
      {duplicateAmount && <>
        <h4>Fix the duplicate amount</h4>
        <p>Take the amount from the confirmed order. For a single-recipient link, set it once in the generator.</p>
        <pre>{'const params = new URLSearchParams({ amount: confirmedOrderAmount })\nconst uri = "zcash:" + recipient + "?" + params.toString()'}</pre>
      </>}
      {invalidMemo && <>
        <h4>Fix the memo in Node.js</h4>
        {tex && <p>Remove the memo for TEX. For a memo, confirm a shielded recipient with the payee.</p>}
        <p>For a memo-capable recipient, encode the memo bytes before building the link.</p>
        <pre>{'const bytes = Buffer.from(memo, "utf8")\nif (bytes.length > 512) throw Error("Memo too long")\nparams.set("memo", bytes.toString("base64url"))'}</pre>
      </>}
      <p>Run the failing case again and check the new output.</p>
    </details>}
    {report && <button type="button" className={c.secondary} onClick={openReport}>
      Get an optional AI report
    </button>}
    {!!outage && !offline && !networkIsPrimary && <button type="button" className={c.secondary} onClick={openNetwork}>
      <Server size={16} /> Compare servers for line {outage}
    </button>}
    {score > 0 && <details>
      <summary>Why this was flagged<ChevronRight /></summary>
      <p>Privacy Leak Score · {score}/100</p>
      <meter min={0} max={100} value={score} aria-label="Privacy Leak Score" />
      <small>Review priority from detected signals. Shared IPs can represent several people.</small>
      {!!audit.masked && <p>+100 · {audit.masked} sensitive matches</p>}
      {evidence.map(item => <small key={item}>{item}</small>)}
      {!!memo && <p>+30 · Personal memo data on line {memo}. Remove customer details before sharing.</p>}
      {!!pool && <p>+45 · Line {pool} describes shielded funding for a transparent destination. A transparent output exposes its amount.</p>}
      {link && <p>+25 · Same client · {link.first} (line {link.from}) → {link.first === 'GetTransaction' ? 'GetTreeState' : 'GetTransaction'} (line {link.to}) · {link.ms} ms</p>}
    </details>}
  </div>
}
