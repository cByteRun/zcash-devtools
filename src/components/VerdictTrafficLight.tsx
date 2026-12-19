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
import { test as testRecipient } from '../../tests/fixtures/zip321-vectors.json'
import type { NetResult, Network } from '../../shared/contracts'
import { MAX, verdict } from '../engine/decide'
import { decodeAddress } from '../engine/address'
import { inspectPayment, type comparePaymentOrder } from '../engine/sdk'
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
const testPayment = `zcash:${testRecipient}?amount=0.0005`
const paymentExamples = [
  { label: 'Two amounts', uri: testPayment + '&amount=0.01' },
  { label: 'One amount', uri: testPayment },
]

function PaymentRuleExample() {
  const [results, setResults] = useState<ReturnType<typeof inspectPayment>[]>([])

  return (
    <>
      <button type="button" className={c.secondary} onClick={() =>
        setResults(paymentExamples.map(({ uri }) => inspectPayment(uri, 'test')))
      }>
        Run Testnet example
      </button>
      {results.length > 0 && (
        <div role="status" aria-label="Testnet example results">
          <ul>
            {results.map(({ status, findings }, index) => (
              <li key={paymentExamples[index].label}>
                {paymentExamples[index].label} → {status}
                {findings.map(({ code }) => ` · ${code}`).join('')}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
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
  openTransaction: () => void
  reference: string
  setReference: (value: string) => void
  comparison: ReturnType<typeof comparePaymentOrder> | undefined
  compareReference: () => void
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
  const comparing = !!p.reference.trim()
  const recipient = !secret && (p.audit.kind === 'Address' || payment)
    ? decodeAddress(payment ? payment.pathname || payment.searchParams.get('address') || '' : p.audit.copy.trim())
    : undefined
  const orderMatches = p.comparison?.length === 0
  const canShare = !comparing || orderMatches
  const title = payment ? 'Payment link passed format checks' : secret
    ? 'Stop. Keep this log private'
    : !first || status === 'UNKNOWN'
      ? labels[status]
      : status === 'WARN' && first.detail?.startsWith('Review ')
        ? first.detail
        : labels[status] + '. ' + (first.detail || rules[first.code][1])
  const description = secret
    ? 'The log may contain a secret. Remove it from the copy before sharing.'
    : duplicateAmount
      ? 'This link specifies more than one amount. Confirm the intended amount against the order, keep one amount, then check again.'
      : first
        ? rules[first.code][2]
        : payment
          ? 'The link passed the ZIP-321 and address checks for the selected network.'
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
      {payment && p.comparison !== undefined ? (
        <>
          <Banner status={orderMatches ? 'PASS' : p.comparison ? 'BLOCK' : 'UNKNOWN'}
            title={orderMatches ? 'Order matches' : p.comparison ? 'Stop. Order differs' : 'Expected link could not be checked'}>
            {orderMatches
              ? 'Recipient, amount, and memo match. Release CI uses the same comparison.'
              : p.comparison
                ? 'Different fields: ' + p.comparison.join(', ') + '. Correct the checkout link and recheck.'
                : 'Use a passing single-recipient ZIP-321 link for the selected network, up to 256 KiB.'}
          </Banner>
          {!!p.comparison?.length && (
            <div className={c.resultAction}>
              <button className={c.primary} onClick={() => p.edit()}>Review payment link <ArrowRight /></button>
            </div>
          )}
        </>
      ) : (
        <Banner status={status} title={title}>{description}</Banner>
      )}
      {first && (
        <div className={c.resultAction}>
          <button className={c.primary} onClick={action}>
            {secret
              ? 'Create redacted copy'
              : duplicateAmount
                ? first.line ? 'Fix amount on line ' + first.line : 'Fix payment amount'
                : first.line ? 'Review line ' + first.line : 'Review input'}
            {secret ? <Copy /> : <ArrowRight />}
          </button>
          {secret && <p className={c.note}>A separate copy preserves the original</p>}
          {urls?.length === 1 && (
            <button className={c.link} onClick={() => p.isolate(urls[0])}>
              Check payment link separately
            </button>
          )}
        </div>
      )}
      <div className={c.findings}>
        {p.audit.kind === 'ZIP-321' && !secret && (
          <details>
            <summary>Wallet import coverage</summary>
            <p>Import of this exact request, including memo and indexed payments, needs a versioned wallet test.</p>
            <ul>{['Zashi', 'Ywallet', 'Edge', 'Nighthawk'].map((wallet) => (
              <li key={wallet}>{wallet} · unverified in this project</li>
            ))}</ul>
          </details>
        )}
        {typeof recipient === 'object' && (
          <details>
            <summary>Recipient and receiver types</summary>
            <p>{recipient.net === 'test' ? 'Testnet' : 'Mainnet'} · {recipient.kind}</p>
            <ul>{recipient.receivers.map((receiver) => <li key={receiver}>{receiver}</li>)}</ul>
            <p>The wallet chooses the transaction inputs and the receiver it uses.</p>
          </details>
        )}
        {p.hasCopy && p.audit.kind === 'Log' && !secret && (
          <div className={c.checked}>
            <CircleCheck />
            Secret redacted in the copy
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
              <p>{f.code === 'INVALID_URI' && f.detail === 'Duplicate amount'
                ? 'Confirm the intended amount against the order or with the sender, then keep one amount and recheck.'
                : why}</p>
              {!secret && f.line && (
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
                  {observation.caseId === 'W5' && observation.wallets.length > 0 && <PaymentRuleExample />}
                </>
              )}
            </details>
          )
        })}
        {!first && !payment && (
          <>
            <div className={c.checked}>
              <CircleCheck />
              No recognized secret patterns found
            </div>
            <div className={c.checked}>
              <CircleCheck />
              Local check complete
            </div>
          </>
        )}
      </div>
      {!first && !payment && (
        <button className={c.primary} onClick={action}>
          {copied || 'Copy checked text'} <Copy />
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
          <details open={comparing || undefined} className={c.orderReview}>
            <summary>Compare with expected order</summary>
            <p>Paste a ZIP-321 link from the order record or test fixture. Both links stay in this tab.</p>
            <textarea
              className={c.tx}
              aria-label="Expected order payment URI"
              placeholder="Paste the expected zcash: URI"
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              rows={2}
              maxLength={MAX}
              value={p.reference}
              onChange={(event) => p.setReference(event.target.value)}
            />
            <button className={c.secondary} disabled={!comparing} onClick={p.compareReference}>
              Compare order
            </button>
            {comparing && p.comparison === undefined && <p>Compare the order to enable QR and copying.</p>}
          </details>
          {canShare && (image === 'error' ? (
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
              className={c.primary}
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
          ))}
          {canShare && <button className={c.link} onClick={action}>
            {copied || 'Copy checked payment link'} <Copy size={17} />
          </button>}
        </div>
      )}
      {p.backToLog && (
        <button className={c.link} onClick={p.backToLog}>Back to redacted log</button>
      )}
      {p.remote && (
        <button className={c.link} onClick={p.openNetwork}>
          Network result · {p.remote.code ? rules[p.remote.code][1] : 'Verification passed'}
        </button>
      )}
      {!p.offline && !secret && (p.audit.kind === 'ZIP-321' || p.hasCopy) && (
        <details className={c.transactionHelp}>
          <summary>Payment already submitted?</summary>
          <p>A link check covers the request. To investigate a pending transfer, use the transaction ID from the wallet.</p>
          <button className={c.link} onClick={p.openTransaction}>Check a submitted transaction</button>
        </details>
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
