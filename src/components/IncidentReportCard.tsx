import { useLanguage } from '../i18n'
import { useState, useEffect, useRef } from 'react'
import { LockKeyhole } from 'lucide-react'
import { report, availability } from '../api'
import { qr, paymentURI } from '../engine/zip321Builder'
import { type Advice, type Network, type Flag, type Order } from '../../shared/contracts'
import { Banner } from './VerdictTrafficLight'
import c from '../App.module.css'

const criticalLeakExample: Advice[] = [{
  code: "SECRET_PATTERN",
  priority: "P0",
  impact: "A committed secret could let an attacker access wallet, node, or service resources if it is exposed.",
  fix: "Remove the secret from the code, rotate it, and load it at runtime from a managed secret store.",
  test: "Add a CI check that fails the build when a secret-like pattern appears in the repository.",
}]

function ReportAdvice({ advice }: { advice: Advice[] }) {
  return advice.map(({ code, priority, impact, fix, test }) => (
    <div key={code} className={c.advice}>
      <strong>{priority} · {impact}</strong>
      <p>{fix}</p>
      <p>{test}</p>
    </div>
  ))
}

export function IncidentReportCard({ flags, close, showExample }: {
  flags: Flag[]
  close: () => void
  showExample: boolean
}) {
  const { locale, t } = useLanguage()
  const [order, setOrder] = useState<Order>(),
    [busy, setBusy] = useState(false),
    [retryAction, setRetryAction] = useState<'read' | 'check'>(),
    [checkedAt, setCheckedAt] = useState<Date>(),
    [paymentConfirmed, setPaymentConfirmed] = useState(false),
    [consent, setConsent] = useState(false),
    [image, setImage] = useState(''),
    [net, setNet] = useState<Network | null>()
  const inFlight = useRef(false)
  useEffect(() => {
    let current = true
    availability()
      .then((v) => {
        if (current) setNet(v.network === 'main' || v.network === 'test' ? v.network : null)
      })
      .catch(() => {
        if (current) setNet(null)
      })
    return () => {
      current = false
    }
  }, [])
  const price = net === 'main' ? '0.0005 ZEC' : '0.0005 TAZ'
  const chain = net === 'main' ? 'Mainnet' : 'Testnet'
  async function run(action: 'create' | 'check' | 'read' | 'close', background = false) {
    if (!net) return
    if (inFlight.current) {
      if (!background) setBusy(true)
      return
    }
    inFlight.current = true
    if (!background) setBusy(true)
    try {
      const response = await report(action, flags, net)
      if (action === 'close' && response.state === 'EMPTY') {
        close()
        return
      }
      if (response.network && response.network !== net) throw Error('network')
      if (
        response.state === 'PENDING' &&
        response.address &&
        !response.reason &&
        response.network === net &&
        response.expires! > Date.now()
      )
        setImage(await qr(response.address, net))
      else setImage('')
      setOrder(response)
      if (response.state === 'EMPTY' || action === 'create') setPaymentConfirmed(false)
      if (['PAID', 'GENERATING', 'COMPLETE'].includes(response.state) ||
          response.reason === 'report_retry' || response.reason === 'report_review') setPaymentConfirmed(true)
      setRetryAction(undefined)
      if (action === 'read' || action === 'check') setCheckedAt(new Date())
    } catch {
      setConsent(false)
      setRetryAction(action === 'check' ? 'check' : 'read')
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }
  useEffect(() => {
    if (!order || !['PENDING', 'PAID', 'GENERATING', 'RETRYABLE'].includes(order.state) || busy || retryAction) return
    const timer = setTimeout(
      () => run(order.state === 'GENERATING' ? 'read' : 'check', true),
      order.state === 'RETRYABLE' ? 20000 : order.state === 'PENDING' ? 12000 : 5000,
    )
    return () => clearTimeout(timer)
  }, [order, busy, retryAction])
  useEffect(() => {
    if (!image || !order?.expires) return
    const timer = setTimeout(() => setImage(''), Math.max(0, order.expires - Date.now()))
    return () => clearTimeout(timer)
  }, [order, image])
  const state = order?.state
  const reportDelayed = order?.reason === 'report_retry' ||
    (order?.reason !== 'payment_retry' && paymentConfirmed)
  const checkLabel = order?.reason === 'active' ? 'Check existing report'
    : order?.reason === 'report_recovery'
    ? 'Try backup model'
    : paymentConfirmed || state === 'REVIEW' || state === 'EXPIRED'
    ? 'Check report status'
    : 'Check report payment'
  const reportInfo = (
    <div className={c.stack}>
      {showExample && (
        <details>
          <summary>{t("View example AI report")}</summary>
          <p>{t("Recorded Overpay response for the synthetic Critical Leak example. Testnet · December 19, 2026.")}</p>
          <ReportAdvice advice={criticalLeakExample} />
          <div className={c.row}>
            {t("Recorded inference cost")}<strong>$0.000222</strong>
          </div>
        </details>
      )}
      <p className={c.info}>{t("Overpay models can be busy. Your report may take longer to generate.")}</p>
    </div>
  )
  if (!net)
    return (
      <div className={c.stack}>
        <h2>{t("Optional AI report")}</h2>
        {reportInfo}
        <p role="status">
          {net === null
            ? t("Payments are unavailable. Validation codes stayed in your browser.")
            : t("Checking service availability…")}
        </p>
        <button className={c.secondary} onClick={close}>
          {t("Back to local results")}
        </button>
      </div>
    )
  if (retryAction && (!state || state === 'EMPTY' || state === 'UNAVAILABLE'))
    return (
      <div className={c.stack}>
        <h2>{t("Optional AI report")}</h2>
        {reportInfo}
        <Banner status="WARN" title={t("Could not check the report service")}>
          {t("Keep this browser session. Check the report before trying to pay again.")}
        </Banner>
        <button className={c.primary} disabled={busy} onClick={() => run(retryAction)}>
          {t(checkLabel)}
        </button>
      </div>
    )
  if (order?.reason === 'session_invalid' || order?.reason === 'session_network')
    return (
      <div className={c.stack}>
        <h2>{t("Optional AI report")}</h2>
        {reportInfo}
        <Banner status="WARN" title={t("This server cannot reopen the report session")}>
          {t("If you paid, keep this browser session and reopen the original deployment and payment network. If you never paid, open this page in a private window to get a fresh invoice.")}
        </Banner>
        <button className={c.primary} disabled={busy} onClick={() => run('read')}>
          {t("Check existing report")}
        </button>
      </div>
    )
  const advice = order?.advice
  if (advice)
    return (
      <div className={c.stack}>
        <h2>{t("Overpay AI report")}</h2>
        <p>{t("Verify the model’s recommendations before applying them.")}</p>
        <ReportAdvice advice={advice} />
        {order && (
          <>
            <div className={c.row}>
              {t("Payment ·") + ' '}{chain}
              <strong>{price}</strong>
            </div>
            <div className={c.row}>
              {t("Overpay cost")}<strong>{order?.cost ? '$' + order.cost : t("Receipt unavailable")}</strong>
            </div>
          </>
        )}
        <button className={c.secondary} onClick={close}>
          {t("Back to local results")}
        </button>
        <details>
          <summary>{t("Finish order")}</summary>
          <p>
            {t("Save your report before removing access from this browser. Providers retain their records.")}
          </p>
          <button className={c.link} disabled={busy} onClick={() => run('close')}>
            {t("Remove access and allow a new order")}
          </button>
        </details>
      </div>
    )
  return (
    <div className={c.stack}>
      <h2>{t("Optional AI report")}</h2>
      {reportInfo}
      {!state || state === 'EMPTY' || state === 'UNAVAILABLE' ? (
        <>
          {flags.length > 0 && (
            <>
              <p>
                {t("Get prioritized fixes and a way to verify each change. The model receives only the listed codes and priorities.")}
              </p>
              <div className={c.payload}>
                {flags.map((f) => (
                  <code key={f.code}>
                    {f.priority} · {f.code}
                  </code>
                ))}
              </div>
              <div className={c.local}>
                <LockKeyhole size={19} />
                {t("This request excludes your log, addresses, transaction ID, and keys")}
              </div>
              <div className={c.row}>
                {t("AI report price ·") + ' '}{chain}
                <strong>{price}</strong>
              </div>
              {state !== 'UNAVAILABLE' && (
                <>
                  <label className={c.check}>
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                    />
                    {t("The provider sees the payment. The codes may reveal the type of issue. I consent to sending the listed codes and priorities to Overpay after payment is confirmed.")}
                  </label>
                  <button
                    className={c.primary}
                    disabled={!consent || busy}
                    onClick={() => run('create')}
                  >
                    {t("Get an optional AI report ·") + ' '}{price}
                  </button>
                </>
              )}
            </>
          )}
          {state === 'UNAVAILABLE' && (
            <p className={c.info}>{t("Purchases are disabled. Free preflight checks are available.")}</p>
          )}
          {state === 'EMPTY' && (
            <p>
              {t("No active session found. If you already paid, check your wallet history and contact the service operator before trying again.")}
            </p>
          )}
          {!flags.length && !state && (
            <p>
              {t("Reopen an existing report in this browser at no additional cost.")}
            </p>
          )}
          {state !== 'UNAVAILABLE' && (
            <button disabled={busy} className={c.link} onClick={() => run('read')}>
              {t("Check existing report")}
            </button>
          )}
        </>
      ) : (
        <>
          {state === 'EXPIRED' && (
            <button className={c.secondary} disabled={busy} onClick={() => run('close')}>
              {t("Close unpaid invoice")}
            </button>
          )}
          {order?.flags && (
            <div className={c.payload}>{t("Report findings ·") + ' '}{order.flags.map((f) => f.code).join(', ')}</div>
          )}
          {state === 'PENDING' &&
            order?.address &&
            image &&
            !order.reason &&
            order.expires! > Date.now() && (
              <>
                <h3>{t("Pay for the AI report")}</h3>
                <p>
                  {t('{price} on {chain}. Expires at {time}.', { price, chain, time: new Date(order.expires!).toLocaleTimeString(locale === 'en' ? 'en-US' : locale) }) + ' '}
                  {net === 'main'
                    ? t("This payment uses real ZEC. Check the address and amount in your wallet.")
                    : t("Use Testnet funds only.")}
                </p>
                <img className={c.qr} src={image} alt={t("Payment QR code for the AI report")} />
                <code className={c.payload}>{paymentURI(order.address, net)}</code>
              </>
            )}
          {state === 'REVIEW' && order?.cost !== undefined && (
            <div className={c.row}>
              {t("Overpay cost")}<strong>${order.cost}</strong>
            </div>
          )}
          <Banner
            status={retryAction || state === 'REVIEW' || state === 'RETRYABLE' ? 'WARN' : 'UNKNOWN'}
            title={
              t(retryAction ? 'Could not check the report service' : {
                COMPLETE: 'Report ready',
                PENDING: order?.reason === 'underpaid' ? 'Underpayment'
                  : order?.reason === 'confirming' ? 'Awaiting confirmation' : 'Waiting for payment',
                PAID: 'Payment confirmed',
                EXPIRED: 'Invoice expired',
                GENERATING: 'Generating report',
                RETRYABLE: reportDelayed ? 'Overpay response delayed' : 'Payment verification delayed',
                REVIEW: order?.reason === 'active' ? 'Another report order is active' : 'Review required',
              }[state])
            }
          >
            {t(retryAction ? 'Keep this browser session. Check the report again before paying.' : {
              PENDING: order?.reason === 'confirming'
                ? 'The gateway found the payment. Wait for more confirmations from the network.'
                : order?.reason === 'underpaid'
                  ? 'The gateway found less than the invoice amount. Save the payment details and contact the operator.'
                  : 'The gateway has yet to see a confirmed payment. If you already sent it, check its status in your wallet and wait.',
              PAID: 'Your report payment is verified. Overpay will start the analysis.',
              GENERATING: 'Overpay is preparing the report. This page checks report status automatically.',
              RETRYABLE: reportDelayed
                ? 'Your report payment is verified. Guard will retry this report automatically.'
                : 'The payment gateway is temporarily unavailable. Guard will check the same invoice again automatically.',
              REVIEW: order?.reason === 'active'
                ? 'Reopen the existing invoice or report in this browser.'
                : order?.reason === 'multiple_outputs'
                ? 'The gateway found multiple confirmed outputs for this invoice. Do not pay again. Keep this browser session and save the payment details for the operator.'
                : order?.reason === 'payment_review'
                  ? 'The gateway could not verify this invoice automatically. Do not pay again. Keep this browser session and save the payment details for the operator.'
                  : order?.reason === 'report_review'
                    ? 'Payment was verified. The report needs review. Keep this browser session and check the same order again without paying.'
                    : order?.reason === 'report_recovery'
                      ? 'Payment was verified. The last model was unavailable and Overpay refunded the inference charge. You can try another model without paying again.'
                      : order?.reason === 'report_unavailable'
                        ? 'Payment was verified. Overpay could not generate the report and refunded the inference charge. Keep this browser session for operator review. Do not pay again.'
                    : 'Keep this browser session and save the payment details for the operator.',
              EXPIRED: 'The invoice window has ended. If you paid, keep this session and contact the operator.',
              COMPLETE: 'Your report is ready.',
            }[state])}
          </Banner>
          <button
            className={c.primary}
            disabled={busy}
            onClick={() =>
              run(retryAction ?? (state === 'GENERATING' || state === 'EXPIRED' || order?.reason === 'active' ? 'read' : 'check'))
            }
          >
            {t(checkLabel)}
          </button>
          {checkedAt && <p role="status">{t("Last checked at") + ' '}{checkedAt.toLocaleTimeString(locale === 'en' ? undefined : locale)}</p>}
        </>
      )}
    </div>
  )
}
