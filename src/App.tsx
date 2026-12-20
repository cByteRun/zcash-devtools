import { LanguagePicker, StableText, useTranslation } from './i18n'
import incidents from '../tests/fixtures/incidents.json'
import { useRef, useState, useEffect } from 'react'
import { ArrowLeft, ChevronRight, FileText, LockKeyhole, QrCode, X } from 'lucide-react'
import { priority, type Audit, type NetResult, type Network, type Finding } from '../shared/contracts'
import { MAX, order } from './engine/decide'
import { comparePaymentOrder } from './engine/sdk'
import LocalWorker from './preflight.worker?worker&inline'

import { CheckoutDiff, CheckoutQr } from './components/CheckoutQr'
import { checkoutFromLog } from './engine/checkoutQr'
import { checkoutIncident } from '../tests/fixtures/checkout-presets'
import { PreflightInput } from './components/PreflightInput'
import { Empty, VerdictTrafficLight } from './components/VerdictTrafficLight'
import { NetworkStatusPill } from './components/NetworkStatusPill'
import { IncidentReportCard } from './components/IncidentReportCard'
import checkoutExample from '../tests/fixtures/checkout-support.txt?raw'
import walletdExample from '../tests/fixtures/walletd-sync-support.txt?raw'
import orderExample from '../tests/fixtures/checkout-order.txt?raw'
import zgoExample from '../tests/fixtures/zgo-login-support.txt?raw'
import databaseExample from '../tests/fixtures/invoice-database-support.txt?raw'
import scanExample from '../tests/fixtures/walletd-scan-support.txt?raw'
import mixedCheckoutExample from '../tests/fixtures/mixed-checkout-support.txt?raw'
import mixedWalletdExample from '../tests/fixtures/mixed-walletd-support.txt?raw'
import seedExample from '../tests/fixtures/seed-checkout-support.txt?raw'
import heightExample from '../tests/fixtures/lightwalletd-height-support.txt?raw'
import { test as testRecipient, sapling as testSapling } from '../tests/fixtures/zip321-vectors.json' with { type: 'json' }
import c from './App.module.css'

const exampleOrder = orderExample.trim()
const examples = [
  ...incidents,
  {
    label: 'Checkout QR incident', text: checkoutIncident, reference: '',
    note: 'Synthetic JSON log with a fake viewing key, padded memo and stale checkout amount.',
    source: 'https://forum.zcashcommunity.com/t/zgo-the-zcash-register/41885',
    sourceLabel: 'ZGo checkout flow',
  },
  {
    label: 'Seed and checkout error', text: seedExample.trimEnd(), reference: exampleOrder,
    note: 'Invented support log with the public BIP-39 test mnemonic, a fake viewing key, and a duplicate payment amount.',
    source: 'https://github.com/trezor/python-mnemonic/blob/master/vectors.json', sourceLabel: 'Public mnemonic test vectors',
  },
  {
    label: 'Indexed payment and memo',
    text: 'zcash:' + testSapling + '?amount=0.0005&memo=ZGVtbw&label=Test%20order&address.1=' + testRecipient + '&amount.1=0.01',
    reference: '',
    note: 'Synthetic multi-payment request. Check both recipients, then inspect wallet import evidence.',
    source: 'https://zips.z.cash/zip-0321', sourceLabel: 'ZIP-321 indexed parameters and memo rules',
  },
  {
    label: 'TEX withdrawal', text: 'textest1s2rt77ggv6q989lr49rkgzmh5slsksa90ej7wz', reference: '',
    note: 'Synthetic Testnet adaptation of the ZIP-320 vector. Review transparent funding and receiver type.',
    source: 'https://zips.z.cash/zip-0320', sourceLabel: 'ZIP-320 TEX specification',
  },
  {
    label: 'Unexpected walletd height', text: heightExample.trimEnd(), reference: '',
    note: 'Invented reproduction of an unexpectedly low reported height. Check the configured server separately.',
    source: 'https://github.com/zcash/lightwalletd/issues/400', sourceLabel: 'Public lightwalletd height report',
  },
  {
    label: 'Mixed checkout log', text: mixedCheckoutExample.trimEnd(), reference: exampleOrder,
    note: 'Synthetic app, proxy, and walletd output. Find the key near startup and the broken ZIP-321 link after line 100.',
    source: 'https://github.com/btcpayserver/btcpayserver/issues/6628', sourceLabel: 'Published multi-service invoice log',
  },
  {
    label: 'Mixed walletd log', text: mixedWalletdExample.trimEnd(), reference: '',
    note: 'Synthetic scan and timeout excerpts. Keep the failure context while reviewing the scan range, transaction ID, and gateway ID.',
    source: 'https://forum.zcashcommunity.com/t/payment-gateway-btc-pay/40207/40', sourceLabel: 'Published Zcash walletd scan log',
  },
  {
    label: 'Checkout bug', text: checkoutExample.trimEnd(), reference: exampleOrder,
    note: 'Invented checkout log. Mask a viewing key and recheck the duplicate amount.',
    source: 'https://zips.z.cash/zip-0321', sourceLabel: 'ZIP-321 specification',
  },
  {
    label: 'Wrong order amount', text: exampleOrder.replace('amount=0.0005', 'amount=0.01'), reference: exampleOrder,
    note: 'Invented order mismatch. Catch a wrong amount in a well-formed link.',
    source: 'https://zips.z.cash/zip-0321', sourceLabel: 'ZIP-321 specification',
  },
  {
    label: 'Walletd timeout', text: walletdExample.trimEnd(), reference: '',
    note: 'Based on a public log with a shortened request ID. Review the ID before sharing the timeout.',
    source: 'https://forum.zcashcommunity.com/t/upgrade-btcpayserver-zcash-plugin-for-2-1/50800/13',
    sourceLabel: 'Zcash plugin support log',
  },
  {
    label: 'ZGo login QR', text: zgoExample.trimEnd(), reference: '',
    note: 'Based on a public QR report that showed a session memo and a missing recipient. Mask the memo and recheck the link.',
    source: 'https://forum.zcashcommunity.com/t/zgo-migration-to-zebra-grant-application/53225/25',
    sourceLabel: 'ZGo integration report',
  },
  {
    label: 'Invoice database error', text: databaseExample.trimEnd(), reference: '',
    note: 'Synthetic ZEC variant of a public BTC database log. Review the raw address while keeping the error for support.',
    source: 'https://github.com/btcpayserver/btcpayserver/issues/6628', sourceLabel: 'BTCPay invoice issue',
  },
  {
    label: 'Walletd transaction scan', text: scanExample.trimEnd(), reference: '',
    note: 'Based on a public log with the ID removed. Review a full transaction ID before posting a scan excerpt.',
    source: 'https://forum.zcashcommunity.com/t/payment-gateway-btc-pay/40207?page=2',
    sourceLabel: 'BTCPay Zcash walletd discussion',
  },
]

function Layers() {
  return (
    <svg className={c.layers} viewBox="0 0 328 154" aria-hidden="true">
      <defs>
        <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.35" fill="#c9d4dd" />
        </pattern>
      </defs>
      <path fill="url(#dots)" d="M0 0H328V154H0Z" />
      {[2, 1, 0].map((n) => (
        <g
          key={n}
          transform={'translate(66,' + (2 + n * 23) + ')'}
          stroke="#16283a"
          strokeWidth="1.8"
          strokeLinejoin="round"
        >
          <path d="M0 48 97 3 194 48v9L97 103 0 57Z" fill={n ? '#c3d2dd' : '#d49e18'} />
          <path d="M0 48 97 3 194 48 97 94Z" fill={n ? 'white' : '#ffca42'} />
        </g>
      ))}
      <path
        d="M135 39H173L148 64H186M161 33l-6 6m7 25-6 6"
        stroke="#142438"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  )
}
type Panel = 'result' | 'network' | 'compare' | 'transaction' | 'report' | 'rules'
export default function App() {
  const t = useTranslation()
  const [checkoutQr, setCheckoutQr] = useState(true)
  const [handoff, setHandoff] = useState({ id: 0, reference: '' })
  const offline = typeof location !== 'undefined' && location.protocol === 'file:'
  const [text, setText] = useState(''),
    [original, setOriginal] = useState(''),
    [redactedLog, setRedactedLog] = useState(''),
    [selectedExample, setSelectedExample] = useState(''),
    [reference, setReference] = useState(''),
    [comparison, setComparison] = useState<ReturnType<typeof comparePaymentOrder>>(),
    [audit, setAudit] = useState<Audit | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [net, setNet] = useState<Network>('main'),
    [remote, setRemote] = useState<NetResult>(),
    [panel, setPanel] = useState<Panel>('result')
  const worker = useRef<Worker | null>(null),
    right = useRef<HTMLElement>(null),
    runId = useRef(0)
  function cancel() {
    runId.current++
    worker.current?.terminate()
    worker.current = null
  }
  useEffect(() => cancel, [])
  useEffect(() => {
    if (!remote || remote.code) return
    const timer = setTimeout(
      () => setRemote({ ...remote, code: 'INSUFFICIENT_DATA' }),
      Math.max(0, 60000 - remote.latency),
    )
    return () => clearTimeout(timer)
  }, [remote])
  function open(view: Panel) {
    if (view === 'rules' || view === 'report') setCheckoutQr(false)
    setPanel(view)
    requestAnimationFrame(() => {
      const result = right.current
      if (!result) return
      if (window.innerWidth <= 900) {
        result.scrollIntoView({ block: 'start' })
      } else if (view === 'result') {
        result.querySelector(`.${c.resultAction} button`)?.scrollIntoView({ block: 'nearest' })
      }
      result.focus({ preventScroll: true })
    })
  }
  function reset(value: string) {
    cancel()
    setText(value)
    setAudit(null)
    setComparison(undefined)
    setError('')
    setBusy(false)

    setPanel('result')
  }
  function clearInput() {
    reset('')
    setSelectedExample('')
    setOriginal('')
    setRedactedLog('')
    setReference('')
    setRemote(undefined)
    requestAnimationFrame(() => document.getElementById('source')?.focus())
  }
  function execute(value: string, network: Network, expectedOrder?: string, focusResult = true) {
    cancel()
    if (!value.trim() || new TextEncoder().encode(value).length > MAX) {
      setError(
        value.trim()
          ? 'The limit is 256 KiB. Paste a smaller excerpt.'
          : 'Paste a log, address, or payment URI.',
      )
      return
    }
    setBusy(true)
    setError('')
    setAudit(null)
    setComparison(undefined)
    setPanel('result')
    const id = runId.current,
      start = performance.now()
    const timer = setTimeout(() => finish(null), 5000)
    function finish(data: Audit | null) {
      clearTimeout(timer)
      if (id !== runId.current) return
      cancel()
      setBusy(false)
      setAudit(
        data
          ? { ...data, elapsed: Math.ceil(performance.now() - start) }
          : { issues: [{ code: 'WORKER_ERROR' }], kind: 'Error', masked: 0, copy: '', elapsed: 0 },
      )
      if (expectedOrder && data?.kind === 'ZIP-321' && !data.issues.length)
        setComparison(comparePaymentOrder(data.copy, expectedOrder, network))
      if (focusResult) open('result')
    }
    try {
      const w = new LocalWorker()
      worker.current = w
      w.onmessage = (e) => finish(e.data)
      w.onerror = () => finish(null)
      w.postMessage({ text: value, net: network })
    } catch {
      finish(null)
    }
  }
  function mask() {
    if (!audit?.masked) return
    if (!original) setOriginal(text)
    setText(audit.copy)
    execute(audit.copy, net)
  }
  function edit(line?: number) {
    if (audit?.kind === 'Error') {
      reset('')
      return
    }
    const textarea = document.querySelector<HTMLTextAreaElement>('#source')
    if (!textarea) return

    const value = textarea.value
    const start = line === undefined
      ? Math.max(0, value.search(/\S/))
      : value.split('\n').slice(0, line - 1).reduce((offset, row) => offset + row.length + 1, 0)
    const newline = value.indexOf('\n', start)

    // Count visual rows using the editor's width and font, including wrapped log lines.
    const style = getComputedStyle(textarea)
    const measure = document.createElement('div')
    Object.assign(measure.style, {
      position: 'fixed',
      visibility: 'hidden',
      width: textarea.clientWidth + 'px',
      paddingInline: style.paddingInline,
      font: style.font,
      lineHeight: style.lineHeight,
      letterSpacing: style.letterSpacing,
      tabSize: style.tabSize,
      whiteSpace: 'pre-wrap',
      overflowWrap: 'break-word',
    })
    const rowStart = start === 0 ? 0 : value.lastIndexOf('\n', start - 1) + 1
    measure.textContent = value.slice(0, rowStart) + 'x'
    document.body.append(measure)
    const rowHeight = parseFloat(style.lineHeight)
    const rowTop = measure.getBoundingClientRect().height - rowHeight + parseFloat(style.paddingTop)
    measure.remove()

    textarea.focus({ preventScroll: true })
    textarea.setSelectionRange(start, newline < 0 ? value.length : newline)
    textarea.scrollTop = rowTop - (textarea.clientHeight - rowHeight) / 2
    textarea.scrollIntoView({ block: 'center' })
  }
  const issues: Finding[] = [...(audit?.issues ?? [])]
  issues.sort(order)
  const logCheckout = audit?.kind === 'Log' && net === 'test' ? checkoutFromLog(audit.copy) : null
  return (
    <>
      <header className={c.header}>
        <div className={c.wrap}>
          <div className={c.brand}>
            <img src="/guard.svg" alt="" />
            ZecShield Guard
          </div>
          <span className={c.subtitle}><StableText message="Privacy CI for Zcash Payments" /></span>
          <span className={c.private}>
            <LockKeyhole size={19} /><StableText message="In your browser" />
          </span>
          <LanguagePicker className={c.languagePicker} />
          <button className={c.rulesButton} onClick={() => open('rules')} aria-label={t("Validation rules")}>
            <FileText size={21} />
            <span><StableText message="Validation rules" /></span>
            <ChevronRight size={18} />
          </button>
        </div>
      </header>
      <main className={c.wrap}>
        <div className={c.hero}>
          <div>
            <h1><StableText message={checkoutQr ? 'Verify the checkout QR' : 'Check Zcash logs and payments'} /></h1>
            <p>
              <StableText message={checkoutQr
                ? 'Check that the QR presented to the buyer still matches the current order.'
                : 'Paste a log, address, or payment link. See what to fix before sharing or paying.'} />
            </p>
          </div>
          <Layers />
        </div>
        <nav className={c.checkSwitcher} aria-label={t("Preflight checks")}>
          <button type="button" aria-pressed={checkoutQr} onClick={() => setCheckoutQr(true)}>
            <QrCode size={18} aria-hidden="true" />
            <span><StableText message="Verify checkout QR" /></span>
          </button>
          <button type="button" aria-pressed={!checkoutQr} onClick={() => setCheckoutQr(false)}>
            <FileText size={18} aria-hidden="true" />
            <span><StableText message="Payment and log" /></span>
          </button>
        </nav>
        <div hidden={!checkoutQr}>
          <CheckoutQr key={handoff.id} initialReference={handoff.reference}
            clearHandoff={() => setHandoff({ ...handoff, reference: '' })} />
        </div>
        <div className={c.grid} hidden={checkoutQr}>
          <PreflightInput
            {...{ text, busy, net, error }}
            original={!!original && !redactedLog}
            paymentLink={!!redactedLog}
            result={audit}
            examples={examples}
            buildPayment={(uri) => {
              reset(uri)
              execute(uri, net)
            }}
            selectedExample={selectedExample}
            runExample={(example) => {
              setSelectedExample(example.label)
              setText(example.text)
              setOriginal('')
              setRedactedLog('')
              setNet('test')
              setReference(example.reference)
              setRemote(undefined)
              execute(example.text, 'test', example.reference, false)
            }}
            change={reset}
            run={() => execute(text, net)}
            clear={clearInput}
            restore={() => {
              reset(original)
              setOriginal('')
              execute(original, net)
            }}
            offline={offline}
            network={() => open('network')}
            choose={(n) => {
              setNet(n)
              setRemote(undefined)
              if (text.trim()) execute(text, n)
            }}
          />
          <section
            className={c.card}
            tabIndex={-1}
            ref={right}
            aria-label={t("Results and optional checks")}
          >
            {panel !== 'result' && (
              <div className={c.nav}>
                <button onClick={() => open('result')}>
                  <ArrowLeft size={20} />{t("Back to results")}
                </button>
                <button aria-label={t("Close")} onClick={() => open('result')}>
                  <X />
                </button>
              </div>
            )}
            {panel === 'result' &&
              (busy ? (
                <div role="status" className={c.empty}>
                  {t("Running local checks…")}
                </div>
              ) : audit ? (
                <VerdictTrafficLight
                  key={runId.current}
                  audit={audit}
                  nextLog={clearInput}
                  isolate={(uri) => {
                    setRedactedLog(text)
                    reset(uri)
                    execute(uri, net)
                  }}
                  backToLog={redactedLog ? () => {
                    setRedactedLog('')
                    reset(redactedLog)
                    execute(redactedLog, net)
                  } : undefined}
                  hasCopy={!!original && !redactedLog}
                  remote={remote}
                  offline={offline}
                  net={net}
                  {...{ issues, mask, edit }}
                  openReport={() => open('report')}
                  openNetwork={() => open('network')}
                  compareServers={() => open('compare')}
                  openTransaction={() => open('transaction')}
                  reference={reference}
                  comparison={comparison}
                  setReference={(value) => {
                    setReference(value)
                    setComparison(undefined)
                  }}
                  compareReference={() => {
                    setComparison(comparePaymentOrder(audit.copy, reference, net))
                    open('result')
                  }}
                  openRules={() => open('rules')}
                />
              ) : (
                <Empty />
              ))}
            {panel === 'result' && !busy && logCheckout && (
              <section className={c.risk} aria-label={t("Checkout terms from log")}>
                <h3>{t("Checkout terms from log")}</h3>
                {logCheckout.comparison && <CheckoutDiff comparison={logCheckout.comparison} observedLabel={t('Logged by renderer')} />}
                <p>{logCheckout.reference
                  ? t("Check a screenshot to verify what the buyer actually sees.")
                  : t("Get an independent expected order URI and a screenshot of the checkout.")}</p>
                <button type="button" className={c.secondary} onClick={() => {
                  setHandoff({ id: handoff.id + 1, reference: logCheckout.reference })
                  setCheckoutQr(true)
                  requestAnimationFrame(() => document.getElementById('checkout-examples')?.focus())
                }}>{logCheckout.reference ? t("Send expected URI to Verify checkout QR") : t("Open Verify checkout QR")}</button>
                {original && !audit?.masked && (
                  <a className={c.secondary} href={'data:text/plain;charset=utf-8,' + encodeURIComponent(audit?.copy ?? '')}
                    download="checkout-redacted-log.txt">{t("Download redacted log")}</a>
                )}
                {original && !audit?.masked && <p>{t("Review remaining order details and metadata before sharing this copy.")}</p>}
              </section>
            )}
            {(panel === 'network' || panel === 'compare' || panel === 'transaction') && (
              <NetworkStatusPill key={net + panel} net={net} result={remote} checked={setRemote}
                startWithTransaction={panel === 'transaction'} preferComparison={panel === 'compare'} />
            )}
            {panel === 'report' && (
              <IncidentReportCard
                showExample={selectedExample === "Critical Leak" && net === "test" && issues.some(({ code }) => code === "SECRET_PATTERN")}
                close={() => open('result')}
                flags={[...new Set(issues.map(({ code }) => code))].map((code) => ({ code, priority: priority(code) }))}
              />
            )}
            {panel === 'rules' && (
              <div className={c.stack}>
                <h2>{t("Validation rules · v1")}</h2>
                <p>
                  {t("Remove exposed secrets first. Then fix the URI and rerun the check. The redacted copy may still contain addresses.")}
                </p>
                <details open>
                  <summary>{t("Privacy · C01–C04")}</summary>
                  <p>
                    {t("Checks cover recognized key formats, secret fields, and metadata. Addresses in the same record may belong to different people. Unrecognized formats may go undetected.")}
                  </p>
                </details>
                <details>
                  <summary>{t("Payments · C05–C12")}</summary>
                  <p>
                    {t("ZIP-320 defines TEX. ZIP-321 exposes the payment details. Checks cover one recipient, up to eight decimal places, memos up to 512 bytes, address format, and network. NU8 prohibits net inflows into Sapling. Transaction inputs cannot be inferred from the recipient address.")}
                  </p>
                  {[320, 321, 316, 219].map((n) => (
                    <a key={n} href={'https://zips.z.cash/zip-0' + n} target="_blank" rel="noreferrer">
                      ZIP-{n} ↗{' '}
                    </a>
                  ))}
                </details>
                <details>
                  <summary>{t("Network and report · C13–C16")}</summary>
                  <p>
                    {t("Network verification uses two independent references and has its own result. Transaction status requires a separate request. Report access depends on the payment provider and a browser session of up to 12 hours. Providers may retain order data.")}
                  </p>
                </details>
                <p>
                  {t("See the project documentation for test sources and measurement limits.")}
                </p>
              </div>
            )}
          </section>
        </div>
        <footer>
          <span>ZecShield Guard · {offline ? t("Offline edition") : t("Rules v1")}</span>
          {!offline && (
            <button onClick={() => open('report')}>
              {t("My Overpay report") + ' '}<ChevronRight size={16} />
            </button>
          )}
        </footer>
      </main>
    </>
  )
}
