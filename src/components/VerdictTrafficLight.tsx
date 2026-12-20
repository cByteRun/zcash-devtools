import { useTranslation } from '../i18n'
import { paymentFields } from '../engine/compatEngine'
import { IncidentReview } from './IncidentReview'
import { useState } from 'react'
import {
  KeyRound,
  Code2,
  LockKeyhole,
  OctagonAlert,
  TriangleAlert,
  CircleCheck,
  CircleHelp,
  ChevronRight,
  ArrowRight,
  Copy,
} from 'lucide-react'
import { rules, type Finding, type Audit, type Status } from '../../shared/contracts'
import { localQr } from '../engine/zip321Builder'
import walletObservations from '../engine/walletObservations.json'
import { test as testRecipient } from '../../tests/fixtures/zip321-vectors.json' with { type: 'json' }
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
  const t = useTranslation()
  return (
    <>
      <h2>{t("Result")}</h2>
      <div className={c.empty}>
        <h3>{t("Ready to check")}</h3>
        <p>{t("Paste your input or pick a sample. The result will tell you what to fix.")}</p>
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
  const t = useTranslation()
  const [results, setResults] = useState<ReturnType<typeof inspectPayment>[]>([])

  return (
    <>
      <button type="button" className={c.secondary} onClick={() =>
        setResults(paymentExamples.map(({ uri }) => inspectPayment(uri, 'test')))
      }>
        {t("Run Testnet example")}
      </button>
      {results.length > 0 && (
        <div role="status" aria-label={t("Testnet example results")}>
          <ul>
            {results.map(({ status, findings }, index) => (
              <li key={t(paymentExamples[index].label)}>
                {t(paymentExamples[index].label)} → {status}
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
  nextLog: () => void
  openNetwork: () => void
  compareServers: () => void
  openTransaction: () => void
  reference: string
  setReference: (value: string) => void
  comparison: ReturnType<typeof comparePaymentOrder> | undefined
  compareReference: () => void
}
export function VerdictTrafficLight(p: Props) {
  const t = useTranslation()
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
  const validLink = p.audit.kind === 'ZIP-321' && !first
  const payment = validLink && paymentFields(p.audit.copy.trim())
    ? new URL(p.audit.copy.trim())
    : null
  const comparing = !!p.reference.trim()
  const address = payment ? payment.pathname || payment.searchParams.get('address') || '' : p.audit.copy.trim()
  const recipient = !secret && (p.audit.kind === 'Address' || payment) ? decodeAddress(address) : undefined
  const orderMatches = p.comparison?.length === 0
  const canShare = !comparing || orderMatches
  const title = validLink ? t('Payment link passed format checks') : secret
    ? t('Stop. Keep this log private')
    : !first || status === 'UNKNOWN'
      ? t(labels[status])
      : status === 'WARN' && first.detail?.startsWith('Review ')
        ? t(first.detail)
        : t(labels[status]) + '. ' + t(first.detail || rules[first.code][1])
  const outage = !p.offline && p.audit.incident?.outage
  const networkIsPrimary = !!outage && !first
  const description = networkIsPrimary
    ? t('The log reports a server problem on line {line}. Compare public servers for the selected network.', { line: outage })
    : secret
    ? 'Sensitive data found. Create a redacted copy, then review it before sharing.'
    : duplicateAmount
      ? 'This link specifies more than one amount. Confirm the intended amount against the order, keep one amount, then check again.'
      : first
        ? rules[first.code][2]
        : validLink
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
        <h2>{t("Result")}</h2>
        {p.audit.kind === 'Log'
          ? <button type="button" className={c.link} onClick={p.nextLog}>{t("Check next log")}</button>
          : <small>{t(p.audit.kind)} · {t('{ms} ms', { ms: p.audit.elapsed })}</small>}
      </div>
      {payment && p.comparison !== undefined ? (
        <>
          <Banner status={orderMatches ? 'PASS' : p.comparison ? 'BLOCK' : 'UNKNOWN'}
            title={orderMatches ? t("Order matches") : p.comparison ? t("Stop. Order differs") : t("Expected link could not be checked")}>
            {orderMatches
              ? t("Recipient, amount, and memo match. Release CI uses the same comparison.")
              : p.comparison
                ? t('Different fields: {fields}. Correct the checkout link and recheck.', { fields: p.comparison.map(field => t(field)).join(', ') })
                : t("Use a passing single-recipient ZIP-321 link for the selected network, up to 256 KiB.")}
          </Banner>
          {!!p.comparison?.length && (
            <div className={c.resultAction}>
              <button className={c.primary} onClick={() => p.edit()}>{t("Review payment link") + ' '}<ArrowRight /></button>
            </div>
          )}
        </>
      ) : (
        <Banner status={networkIsPrimary ? 'UNKNOWN' : status} title={networkIsPrimary ? t("Review. Server problem in the log") : title}>{t(description)}</Banner>
      )}
      {networkIsPrimary && <div className={c.resultAction}>
        <button className={c.primary} onClick={p.compareServers}>{t("Compare servers for line") + ' '}{outage} <ArrowRight /></button>
      </div>}
      {first && (
        <div className={c.resultAction}>
          <button className={c.primary} onClick={action}>
            {secret
              ? t("Create redacted copy")
              : duplicateAmount
                ? first.line ? t('Fix amount on line {line}', { line: first.line }) : t("Fix payment amount")
                : first.line ? t('Review line {line}', { line: first.line }) : t("Review input")}
            {secret ? <Copy /> : <ArrowRight />}
          </button>
          {secret && <p className={c.note}>{t("A separate copy preserves the original")}</p>}
          {urls?.length === 1 && (
            <button className={c.link} onClick={() => p.isolate(urls[0])}>
              {t("Check payment link separately")}
            </button>
          )}
        </div>
      )}
      <div className={c.findings}>
        <IncidentReview audit={p.audit} net={p.net} offline={p.offline}
          openNetwork={p.compareServers} openReport={p.openReport} networkIsPrimary={networkIsPrimary} />
        {typeof recipient === 'object' && (
          <details>
            <summary>{t("Recipient and receiver types")}</summary>
            {!payment && <code className={c.recipientAddress}>{address}</code>}
            <p>{recipient.net === 'test' ? 'Testnet' : 'Mainnet'} · {recipient.kind}</p>
            <ul>{recipient.receivers.map((receiver) => <li key={receiver}>{receiver}</li>)}</ul>
            <p>{t("The wallet chooses the transaction inputs and the receiver it uses.")}</p>
          </details>
        )}
        {p.hasCopy && p.audit.kind === 'Log' && !secret && (
          <div className={c.checked}>
            <CircleCheck />
            {t("Secret redacted in the copy")}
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
                  {t(f.detail || name)}
                  <small>
                    {f.line ? t('Line {line}', { line: f.line }) + ' · ' : ''}
                    {f.code}
                  </small>
                </div>
                <ChevronRight />
              </summary>
              <p>{f.code === 'INVALID_URI' && f.detail === 'Duplicate amount'
                ? t("Confirm the intended amount against the order or with the sender, then keep one amount and recheck.")
                : t(why)}</p>
              {!secret && f.line && (
                <button className={c.link} onClick={() => p.edit(f.line)}>
                  {t("Review line") + ' '}{f.line}{' ' + t("in input")}
                </button>
              )}
              {f.code === 'INVALID_URI' && f.detail === 'Duplicate amount' && (
                <>
                  <p>{t("Recorded case") + ' '}{observation.caseId} · {observation.network} · {observation.platform} · {observation.date}{t(". One link contained") + ' '}{observation.firstAmount}{' ' + t("and") + ' '}{observation.secondAmount}.</p>
                  <p>{t("Wallet import observations. The form check ended before signing or broadcast.")}</p>
                  <ul>
                    {observation.wallets.map((wallet) => (
                      <li key={wallet.name}>
                        <strong>{wallet.name} {wallet.version}</strong> ({wallet.path}). {observation.caseId}: {wallet.result}{' '}
                        {observation.controlCaseId}{' ' + t("with one amount:") + ' '}{wallet.controlResult}
                      </li>
                    ))}
                  </ul>
                  {observation.caseId === 'W5' && observation.wallets.length > 0 && <PaymentRuleExample />}
                </>
              )}
            </details>
          )
        })}
      </div>
      {!first && !payment && p.audit.kind !== 'Log' && (
        <button className={c.primary} onClick={action}>
          {t(copied || 'Copy checked text')} <Copy />
        </button>
      )}
      {validLink && !payment && <p>{t("All indexed recipients passed format checks. Wallet import requires separate evidence.")}</p>}
      {payment && (
        <div className={c.stack}>
          <p>
            {t("Review the recipient and amount before creating the QR code. Anyone with the QR code can read the entire payment request, including the memo.")}
          </p>
          <p>
            {t("Recipient") + ' '}<strong>{payment.pathname || payment.searchParams.get('address')}</strong><br />
            {t("Amount") + ' '}<strong>{payment.searchParams.has('amount')
              ? payment.searchParams.get('amount') + (p.net === 'test' ? ' TAZ' : ' ZEC')
              : t("Unspecified")}</strong>
          </p>
          <details open={comparing || undefined} className={c.orderReview}>
            <summary>{t("Compare with expected order")}</summary>
            <p>{t("Paste a ZIP-321 link from the order record or test fixture. Both links stay in this tab.")}</p>
            <textarea
              className={c.tx}
              aria-label={t("Expected order payment URI")}
              placeholder={t("Paste the expected zcash: URI")}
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
              {t("Compare order")}
            </button>
            {comparing && p.comparison === undefined && <p>{t("Compare the order to enable QR and copying.")}</p>}
          </details>
          {canShare && (image === 'error' ? (
            <p role="alert">{t("The URI is too long for a QR code or failed validation.")}</p>
          ) : image ? (
            <>
              <img className={c.qr} src={image} alt={t("QR code for the validated payment URI")} />
              <a download="zcash-payment.png" href={image}>
                {t("Save QR code")}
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
              {t("Create QR code locally")}
            </button>
          ))}
          {canShare && <button className={c.link} onClick={action}>
            {t(copied || 'Copy checked payment link')} <Copy size={17} />
          </button>}
        </div>
      )}
      {p.backToLog && (
        <button className={c.link} onClick={p.backToLog}>{t("Back to redacted log")}</button>
      )}
      {p.remote && (
        <button className={c.link} onClick={p.openNetwork}>
          {t("Network result ·") + ' '}{p.remote.code ? t(rules[p.remote.code][1]) : t("Verification passed")}
        </button>
      )}
      {!p.offline && !secret && (p.audit.kind === 'ZIP-321' || p.hasCopy) && (
        <details className={c.transactionHelp}>
          <summary>{t("Payment already submitted?")}</summary>
          <p>{t("A link check covers the request. To investigate a pending transfer, use the transaction ID from the wallet.")}</p>
          <button className={c.link} onClick={p.openTransaction}>{t("Check a submitted transaction")}</button>
        </details>
      )}
      <button className={c.bottom} onClick={p.openRules}>
        <LockKeyhole />
        {t("What was checked?")}
        <ChevronRight />
      </button>
    </>
  )
}
