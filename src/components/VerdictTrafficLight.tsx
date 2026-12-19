import { useState } from 'react'
import {
  KeyRound,
  Code2,
  LockKeyhole,
  ShieldCheck,
  OctagonAlert,
  TriangleAlert,
  CircleCheck,
  CircleHelp,
  ChevronRight,
  FileText,
  ArrowRight,
  Copy,
} from 'lucide-react'
import { rules, type Finding, type Audit, type Status } from '../../shared/contracts'
import { localQr } from '../engine/zip321Builder'
import walletObservations from '../engine/walletObservations.json'
import w5Regression from '../../tests/fixtures/w5-regression.sh?raw'
import type { NetResult, Network } from '../../shared/contracts'
import { verdict } from '../engine/decide'
import c from '../App.module.css'
const labels: Record<Status, string> = {
  BLOCK: 'Stop',
  UNKNOWN: 'Insufficient data',
  WARN: 'Review',
  PASS: 'Checks passed',
}
const icons = { BLOCK: OctagonAlert, UNKNOWN: CircleHelp, WARN: TriangleAlert, PASS: CircleCheck }
export function Banner({
  status,
  title,
  children,
}: {
  status: Status
  title: string
  children: React.ReactNode
}) {
  const Icon = icons[status]
  return (
    <div className={c.banner + ' ' + c[status]} role="status">
      <h3>
        <Icon size={30} />
        {title}
      </h3>
      <div>{children}</div>
    </div>
  )
}
export function Empty() {
  return (
    <>
      <h2>Result</h2>
      <div className={c.empty}>
        <div className={c.radar}>
          <ShieldCheck size={60} strokeWidth={1.6} />
        </div>
        <h3>What does ZecShield Guard check?</h3>
        <ul>
          {[
            'Potential exposure of keys and addresses',
            'Payment amount and format errors',
            'Address and network compatibility',
          ].map((x) => (
            <li key={x}>
              <CircleCheck size={20} />
              {x}
            </li>
          ))}
        </ul>
      </div>
      <div className={c.free}>
        <ShieldCheck />
        Free with no sign-up
      </div>
    </>
  )
}
function W5Regression() {
  const [message, setMessage] = useState('')

  async function copy() {
    try {
      await navigator.clipboard.writeText(w5Regression)
      setMessage('CI regression check copied.')
    } catch {
      setMessage('Clipboard unavailable. Select and copy the script above.')
    }
  }

  return (
    <div className={c.regression}>
      <p>Run from the Guard repository root in a POSIX shell with Node 24+ and dependencies installed.</p>
      <ul>
        <li>Duplicate amount · BLOCK / INVALID_URI (exit 1)</li>
        <li>Single amount · PASS (exit 0)</li>
      </ul>
      <p>The script uses public Testnet fixtures.</p>
      <pre aria-label="W5 regression script" tabIndex={0}><code>{w5Regression}</code></pre>
      <button type="button" className={c.secondary} onClick={copy}>
        Copy CI regression check <Copy aria-hidden="true" />
      </button>
      <p role="status">{message}</p>
      <p>To check your own generator in release CI, write its Testnet payment link to a local file and run:</p>
      <pre><code>node scripts/privacy-ci.mjs --strict --testnet --require-uri &lt; payment-uri.txt</code></pre>
      <p>Use a synthetic order. Exit 0 requires a passing payment link. Any other exit blocks the check.</p>
      <p>To verify the recipient, amount and memo, write the expected link from the synthetic order separately from the generator output.</p>
      <pre><code>node scripts/privacy-ci.mjs --strict --testnet --require-uri --expect-uri=order.uri &lt; payment-uri.txt</code></pre>
    </div>
  )
}

type Props = {
  audit: Audit
  issues: Finding[]
  hasCopy: boolean
  backToLog?: () => void
  isolate: (uri: string) => void
  remote?: NetResult
  offline: boolean
  net: Network
  mask: () => void
  edit: (line?: number) => void
  openReport: () => void
  openRules: () => void
  openNetwork: () => void
}
export function VerdictTrafficLight(p: Props) {
  const [copied, setCopied] = useState(''),
    status = verdict(p.issues),
    first = p.issues[0],
    secret = first?.code === 'SECRET_PATTERN'
  const urls = p.hasCopy && !secret && p.audit.kind === 'Log'
    ? p.audit.copy.match(/zcash:[^\s"'<>}\]]+/gi)
    : null
  const duplicateAmount = first?.code === 'INVALID_URI' && first.detail === 'Duplicate amount'
  const observation = walletObservations.duplicateAmount
  const [image, setImage] = useState('')
  const payment = p.audit.kind === 'ZIP-321' && !first
    ? new URL(p.audit.copy.trim())
    : null
  const title = payment ? 'Payment link passed' : secret
    ? 'Stop. Keep this log private'
    : !first || status === 'UNKNOWN'
      ? labels[status]
      : labels[status] + '. ' + (first.detail || rules[first.code][1])
  const description = secret
    ? 'The log may contain a secret. Remove it from the copy before sharing.'
    : duplicateAmount
      ? 'This link specifies more than one amount. Confirm the intended amount against the order, keep one amount, then check again.'
      : first
        ? rules[first.code][2]
        : payment
          ? 'This payment link passed the supported local checks. Review the recipient and amount below.'
          : 'The supported checks found no issues. Review the text before sharing.'
  async function action() {
    if (secret) return p.mask()

    if (first) return p.edit(first.line)
    try {
      await navigator.clipboard.writeText(p.audit.copy)
      setCopied('Text copied')
    } catch {
      setCopied('Select the text and copy it manually')
    }
  }
  return (
    <>
      <div className={c.heading}>
        <h2>Result</h2>
        <small>
          {p.audit.kind} · {p.audit.elapsed} ms
        </small>
      </div>
      <Banner status={status} title={title}>
        {description}
      </Banner>
      <div className={c.findings}>
        {p.hasCopy && p.audit.kind === 'Log' && !secret && (
          <div className={c.checked}>
            <CircleCheck />
            Key redacted in the copy
          </div>
        )}
        {p.issues.map((f) => {
          const [level, name, why] = rules[f.code],
            Icon =
              f.code === 'SECRET_PATTERN' ? KeyRound : f.code === 'INVALID_URI' ? Code2 : icons[level]
          return (
            <details key={JSON.stringify([f.code, f.line, f.detail])}>
              <summary>
                <span className={c[level]}>
                  <Icon />
                </span>
                <div>
                  {f.detail || name}
                  <small>
                    {f.line ? 'Line ' + f.line + ' · ' : ''}
                    {f.code}
                  </small>
                </div>
                <ChevronRight />
              </summary>
              <p>{why}</p>
              {f.code === 'LOG_METADATA' && f.line && (
                <button className={c.link} onClick={() => p.edit(f.line)}>
                  Review line {f.line} in input
                </button>
              )}
              {f.code === 'INVALID_URI' && f.detail === 'Duplicate amount' && (
                <>
                  <p>Recorded case {observation.caseId} · {observation.network} · {observation.platform} · {observation.date}. One link contained {observation.firstAmount} and {observation.secondAmount}.</p>
                  <p>Wallet import observations. The form check ended before signing or broadcast.</p>
                  <ul>
                    {observation.wallets.map((wallet) => (
                      <li key={wallet.name}>
                        <strong>{wallet.name} {wallet.version}</strong> ({wallet.path}). {observation.caseId}: {wallet.result}{' '}
                        {observation.controlCaseId} with one amount: {wallet.controlResult}
                      </li>
                    ))}
                  </ul>
                  {observation.caseId === 'W5' && observation.wallets.length > 0 && <W5Regression />}
                </>
              )}
            </details>
          )
        })}
        {!first && (
          <>
            <div className={c.checked}>
              <CircleCheck />
              No recognized key patterns found
            </div>
            <div className={c.checked}>
              <CircleCheck />
              Local check complete
            </div>
          </>
        )}
      </div>
      <button className={c.primary} onClick={action}>
        {secret
          ? 'Create redacted copy'
          : first
            ? duplicateAmount
              ? first.line ? 'Fix amount on line ' + first.line : 'Fix payment amount'
              : first.line ? 'Review line ' + first.line : 'Review input'
            : copied || (payment ? 'Copy checked payment link' : 'Copy checked text')}
        {secret || !first ? <Copy /> : <ArrowRight />}
      </button>
      <div className={c.note}>
        {secret ? 'A separate copy preserves the original' : 'Local result · browser checks only'}
      </div>
      {p.backToLog && (
        <button className={c.link} onClick={p.backToLog}>Back to redacted log</button>
      )}
      {urls?.length === 1 && (
        <button className={c.link} onClick={() => p.isolate(urls[0])}>
          Check payment link separately
        </button>
      )}
      {payment && (
        <div className={c.stack}>
          <p>
            Review the recipient and amount before creating the QR code. Anyone with the QR code can read the entire payment request, including the memo.
          </p>
          <p>
            Recipient <strong>{payment.pathname || payment.searchParams.get('address')}</strong><br />
            Amount <strong>{payment.searchParams.has('amount')
              ? payment.searchParams.get('amount') + (p.net === 'test' ? ' TAZ' : ' ZEC')
              : 'Unspecified'}</strong>
          </p>
          {image === 'error' ? (
            <p role="alert">The URI is too long for a QR code or failed validation.</p>
          ) : image ? (
            <>
              <img className={c.qr} src={image} alt="QR code for the validated payment URI" />
              <a download="zcash-payment.png" href={image}>
                Save QR code
              </a>
            </>
          ) : (
            <button
              className={c.secondary}
              onClick={async () => {
                try {
                  setImage(await localQr(p.audit.copy, p.net))
                } catch {
                  setImage('error')
                }
              }}
            >
              Create QR code locally
            </button>
          )}
        </div>
      )}
      {p.remote && (
        <button className={c.link} onClick={p.openNetwork}>
          Network result · {p.remote.code ? rules[p.remote.code][1] : 'Verification passed'}
        </button>
      )}
      {first && !p.offline ? (
        <button className={c.bottom} onClick={p.openReport}>
          <FileText />
          Overpay AI analysis<small>Optional</small>
          <ChevronRight />
        </button>
      ) : (
        <button className={c.bottom} onClick={p.openRules}>
          <LockKeyhole />
          What was checked?
          <ChevronRight />
        </button>
      )}
    </>
  )
}
