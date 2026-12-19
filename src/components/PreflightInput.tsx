import { LockKeyhole, ChevronRight, Code2, RefreshCw, ScanLine, Server } from 'lucide-react'
import type { Audit, Network } from '../../shared/contracts'

import c from '../App.module.css'

type Props = {
  offline: boolean
  text: string
  original: boolean
  paymentLink: boolean
  net: Network
  busy: boolean
  result: Audit | null
  examples: { label: string; text: string; reference: string; note: string; source: string; sourceLabel: string }[]
  selectedExample: string
  runExample: (example: Props['examples'][number]) => void
  buildPayment: (uri: string) => void

  error: string
  change: (s: string) => void
  restore: () => void
  clear: () => void
  run: () => void

  network: () => void
  choose: (v: Network) => void
}
export function PreflightInput(p: Props) {
  const protectedText = p.busy || !!p.result?.masked || p.result?.kind === 'Error'
  const label = p.paymentLink ? 'Payment link' : p.original ? 'Redacted copy' : (p.result?.kind ?? 'Input')
  return (
    <section className={c.card}>
      <div className={c.heading}>
        <h2>Data to check</h2>
        {(p.text || p.original) && (
          <button className={c.link} onClick={p.clear}>
            Clear
          </button>
        )}
      </div>
      <p className={c.inputHelp}>Application log, address, or ZIP-321 URI · up to 256 KiB</p>
      {!p.text && !p.original && (
        <details>
          <summary>Build a payment link</summary>
          <form className={c.stack} onSubmit={(event) => {
            event.preventDefault()
            const fields = new FormData(event.currentTarget)
            const recipient = String(fields.get('recipient')).trim()
            const amount = String(fields.get('amount')).trim()
            const label = String(fields.get('label'))
            const memo = String(fields.get('memo'))
            const bytes = new TextEncoder().encode(memo)
            const encodedMemo = btoa(String.fromCharCode(...bytes)).replace(/=+$/, '').replaceAll('+', '-').replaceAll('/', '_')
            const query = ['amount=' + encodeURIComponent(amount)]
            if (label) query.push('label=' + encodeURIComponent(label))
            if (memo) query.push('memo=' + encodedMemo)
            p.buildPayment('zcash:' + recipient + '?' + query.join('&'))
          }}>
            <label>Recipient <input name="recipient" required pattern="[a-zA-Z0-9]+" maxLength={2048} /></label>
            <label>Amount <input name="amount" required inputMode="decimal" maxLength={32} /></label>
            <label>Label <input name="label" maxLength={256} /></label>
            <label>Memo <input name="memo" maxLength={512} /></label>
            <p>Anyone with the URI or QR can read the label and decode the memo.</p>
            <button type="submit" className={c.secondary}>Build and check link</button>
          </form>
        </details>
      )}
      {p.examples.length > 0 && (
        <div className={c.examplePicker} role="group" aria-label="Synthetic Testnet examples">
          <small>Synthetic examples · Testnet</small>
          <div>
            {p.examples.map((example) => (
                <button
                  key={example.label}
                  type="button"
                  className={c.link}
                  aria-pressed={example.label === p.selectedExample}
                  onClick={() => p.runExample(example)}
                >
                {example.label}
              </button>
            ))}
          </div>
          <details>
            <summary>What the examples show and where they came from</summary>
            <ul>
              {p.examples.map(({ label, note, source, sourceLabel }) => (
                <li key={label}>
                  <strong>{label}</strong> · {note}{' '}
                  <a href={source} target="_blank" rel="noreferrer">{sourceLabel}</a>
                </li>
              ))}
            </ul>
          </details>
        </div>
      )}
      <div className={c.editor}>
        <div className={c.toolbar}>
          <Code2 size={19} />
          <span>{label}</span>
          {p.original && (
            <button className={c.link} onClick={p.restore}>
              Restore original
            </button>
          )}
          <select
            aria-label="Address network"
            value={p.net}
            onChange={(e) => p.choose(e.target.value as Network)}
          >
            <option value="main">Mainnet</option>
            <option value="test">Testnet</option>
          </select>
        </div>
        {protectedText ? (
          <div className={c.preview} aria-label="Protected preview">
            {(p.result?.copy ?? '')
              .split('\n')
              .slice(0, 100)
              .map((l, i) => (
                <div key={i}>
                  <span>{i + 1}</span>
                  <code className={p.result?.issues.some((f) => f.line === i + 1) ? c.mark : ''}>
                    {l.replaceAll('[REDACTED_ZEC_KEY]', '••••••••')}
                  </code>
                </div>
              ))}
            {(p.result?.copy ?? '').split('\n').length > 100 && <p>Showing the first 100 lines</p>}
          </div>
        ) : (
          <textarea
            id="source"
            aria-label="Log, address, or payment URI"
            spellCheck={false}
            autoCorrect="off"
            autoComplete="off"
            autoCapitalize="off"
            value={p.text}
            onChange={(e) => p.change(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') p.run()
            }}
            placeholder={'Paste a log, Zcash address, or zcash: URI…'}
          />
        )}
        <div className={c.hint}>
          {protectedText ? 'Redacted preview' : 'Keep real keys and seed phrases out of this field.'}
        </div>
      </div>
      <div className={c.local}>
        <LockKeyhole size={19} />
        Your input stays in this tab
      </div>
      {p.error && (
        <p role="alert" className={c.error}>
          {p.error}
        </p>
      )}
      <button className={p.result ? c.secondary : c.primary} disabled={p.busy} onClick={p.run}>
        {p.busy
          ? 'Checking…'
          : p.paymentLink
            ? 'Check payment link'
            : p.original
              ? 'Check copy'
            : p.result
              ? 'Check again'
              : 'Check'}
        {p.result ? <RefreshCw /> : <ScanLine />}
      </button>
      <button className={c.bottom} disabled={p.offline} onClick={p.network}>
        <Server /> Check network <small>{p.offline ? 'Web version required' : 'Optional'}</small>
        <ChevronRight />
      </button>
    </section>
  )
}
