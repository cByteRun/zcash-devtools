import { ArrowRight, ChevronRight, CircleCheck, CircleHelp, OctagonX, Play, QrCode, ScanLine } from 'lucide-react'
import { StableText, useTranslation, type Translate } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { compareCheckoutPayload, inspectCheckoutQr, maxQrBytes, maxQrPixels } from '../engine/checkoutQr'
import { localQr } from '../engine/zip321Builder'
import { checkoutPresets, orderA, orderB } from '../../tests/fixtures/checkout-presets'
import c from '../App.module.css'

type Preset = keyof typeof checkoutPresets
type Result = ReturnType<typeof inspectCheckoutQr>
type Comparison = ReturnType<typeof compareCheckoutPayload>
type Terms = Comparison['expected']
const imageError = { status: 'UNKNOWN', reason: 'UNREADABLE_QR' } as const
const headings = {
  UNREADABLE_QR: 'Unknown. QR could not be read',
  INVALID_PAYMENT: 'Stop. Invalid Testnet payment QR',
  INVALID_ORDER: 'Unknown. Expected order could not be checked',
  ORDER_DIFFERS: 'Stop. QR belongs to different payment terms',
  ORDER_MATCHES: 'Pass. QR matches the order',
}
const actions = {
  UNREADABLE_QR: 'Use a clear crop containing one checkout QR and recheck.',
  INVALID_PAYMENT: 'Render the validated order URI and recheck the checkout.',
  INVALID_ORDER: 'Enter an independent Testnet order URI with a positive amount. Give the memo content or omit the memo field.',
  ORDER_DIFFERS: 'Verify the expected order, then regenerate and recheck the checkout QR.',
  ORDER_MATCHES: 'The decoded QR agrees with the expected payment terms.',
}

function taz(units: bigint) {
  const absolute = units < 0n ? -units : units
  const fraction = (absolute % 100000000n).toString().padStart(8, '0').replace(/0+$/, '')
  return (units < 0n ? '−' : '') + String(absolute / 100000000n) + (fraction ? '.' + fraction : '') + ' TAZ'
}

function memoDisplay(terms: NonNullable<Terms>, t: Translate) {
  if (terms.memo === null) return t(terms.memoProblem || 'Absent')
  const bytes = Uint8Array.from(terms.memo, byte => byte.charCodeAt(0))
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  let content = hex
  try {
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    if (!/[\p{C}]/u.test(decoded)) content = JSON.stringify(decoded)
  } catch {
    // Binary memos are shown as hex.
  }
  return [terms.memoProblem && t(terms.memoProblem), bytes.length + ' ' + t('bytes'), content || t('empty')].filter(Boolean).join(' · ')
}

const fields = [
  ['recipient', 'Recipient'], ['network', 'Network'], ['amount', 'Amount'],
  ['memo', 'Memo'], ['label', 'Label'], ['message', 'Message'],
] as const

function term(terms: Terms, field: typeof fields[number][0], t: Translate) {
  if (!terms) return t('Unavailable')
  if (field === 'memo') return memoDisplay(terms, t)
  if (field === 'amount') return terms.amount === null ? t('Unspecified') : taz(terms.amount)
  if (field === 'network') return terms.network === 'test' ? 'Testnet' : 'Mainnet'
  return terms[field] ?? t('Absent')
}

export function CheckoutDiff({ comparison, observedLabel, expand = false }: {
  comparison: Comparison; observedLabel: string; expand?: boolean
}) {
  const t = useTranslation()
  const { expected, observed, mismatches } = comparison
  const delta = expected?.amount != null && observed?.amount != null ? observed.amount - expected.amount : null
  return (
    <>
      {mismatches.length > 0 && <p>{t("Different fields:") + ' '}{mismatches.map((field) => t(field)).join(', ')}</p>}
      {observed?.memoProblem && <p>{t(observed.memoProblem)}. {observed.memoProblem.startsWith('Transparent')
        ? t("A transparent output exposes its amount on-chain and cannot carry the order memo.")
        : t("Correct the memo encoder before publishing the checkout.")}</p>}
      {observed && expected && (mismatches.includes('recipient') || mismatches.includes('network')) && (
        <p>{t("Verify the recipient and network against the order before paying. A different recipient may receive the funds.")}</p>
      )}
      {delta !== null && delta !== 0n && (
        <p><strong>{t("Amount drift")}</strong> · {delta > 0n ? '+' : ''}{taz(delta)} · {t('Potential {kind} of {amount}', { kind: t(delta < 0n ? 'underpayment' : 'overpayment'), amount: taz(delta < 0n ? -delta : delta) })}</p>
      )}
      {(expected || observed) && (
        <details open={expand && mismatches.length > 0}>
          <summary>{t("Compare payment fields")}<ChevronRight aria-hidden="true" /></summary>
          <table className={c.qrDiff}>
            <thead><tr><th scope="col">{t("Field")}</th><th scope="col">{t("Expected order")}</th><th scope="col">{observedLabel}</th></tr></thead>
            <tbody>{fields.map(([field, label]) => (
              <tr key={field} data-different={mismatches.includes(field)}>
                <th scope="row">{t(label)}</th><td>{term(expected, field, t)}</td>
                <td>{term(observed, field, t)}{mismatches.includes(field) && <strong>{' ' + t("· Differs")}</strong>}</td>
              </tr>
            ))}</tbody>
          </table>
        </details>
      )}
    </>
  )
}

export function CheckoutQr({ initialReference, clearHandoff }: { initialReference: string; clearHandoff: () => void }) {
  const t = useTranslation()
  const [example, setExample] = useState<Preset | 'upload' | 'generated'>('upload')
  const [reference, setReference] = useState(initialReference)
  const [sample, setSample] = useState('')
  const [showOrderA, setShowOrderA] = useState(false)
  const [file, setFile] = useState<File>()
  const [fileReset, setFileReset] = useState(0)
  const [result, setResult] = useState<Result>()
  const [elapsed, setElapsed] = useState(0)
  const [busy, setBusy] = useState(false)
  const [repairError, setRepairError] = useState('')
  const [generatedReference, setGeneratedReference] = useState('')
  const verdict = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (busy || !window.matchMedia('(max-width: 900px)').matches) return
    if (result) {
      verdict.current?.focus({ preventScroll: true })
      verdict.current?.scrollIntoView({ block: 'start' })
    }
  }, [busy, result])

  const checkoutLink = example === 'stale' ? (showOrderA ? orderA : orderB)
    : example === 'generated' ? generatedReference : example === 'upload' ? '' : checkoutPresets[example].reference

  async function loadSample(next: Preset) {
    setBusy(true)
    setResult(undefined)
    setRepairError('')
    const preset = checkoutPresets[next]
    try {
      // Deliberately invalid payloads are rendered only from the synthetic fixture catalog.
      const prepared = await QRCode.toDataURL(preset.payload, { scale: preset.scale, margin: 4, errorCorrectionLevel: 'M' })
      setSample(prepared)
      setShowOrderA(false)
      setReference(preset.reference)
      setFile(undefined)
      setExample(next)
      await check(preset.reference, prepared)
    } catch {
      setResult(imageError)
    } finally {
      setBusy(false)
    }
  }

  async function generate() {
    setBusy(true)
    setRepairError('')
    try {
      const expected = reference.trim()
      const replacement = await localQr(expected, 'test')
      setSample(replacement)
      setGeneratedReference(expected)
      setExample('generated')
      await check(expected, replacement)
    } catch {
      setRepairError('The order URI could not be encoded. Review its length and payment fields.')
    } finally {
      setBusy(false)
    }
  }

  async function check(expected: string, imageSource?: string) {
    const start = performance.now()
    setBusy(true)
    setResult(undefined)
    setRepairError('')
    try {
      let image: HTMLImageElement | ImageBitmap
      if (imageSource) {
        image = new Image()
        image.src = imageSource
        await image.decode()
      } else {
        if (!file || !['image/png', 'image/jpeg'].includes(file.type) || file.size > maxQrBytes) throw Error('image')
        image = await createImageBitmap(file)
      }
      try {
        const width = image instanceof ImageBitmap ? image.width : image.naturalWidth
        const height = image instanceof ImageBitmap ? image.height : image.naturalHeight
        if (!width || !height || width * height > maxQrPixels) throw Error('dimensions')
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext('2d')
        if (!context) throw Error('canvas')
        context.fillStyle = 'white'
        context.fillRect(0, 0, width, height)
        context.drawImage(image, 0, 0)
        setResult(inspectCheckoutQr(context.getImageData(0, 0, width, height).data, width, height, expected))
      } finally {
        if (image instanceof ImageBitmap) image.close()
      }
    } catch {
      setResult(imageError)
    } finally {
      setElapsed(Math.ceil(performance.now() - start))
      setBusy(false)
    }
  }

  const repair = result?.status === 'BLOCK' && 'expected' in result && result.expected
  const StatusIcon = result?.status === 'PASS' ? CircleCheck : result?.status === 'BLOCK' ? OctagonX : CircleHelp
  return (
    <div className={c.grid}>
      <section className={c.card} aria-label={t("Checkout QR input")}>
        <div className={c.heading}>
          <h2 className={c.step}><span aria-hidden="true">01</span><StableText message="Checkout QR" /></h2>
          {(example !== 'upload' || reference || file) && (
            <button type="button" className={c.link} disabled={busy} onClick={() => {
              setExample('upload')
              setReference('')
              clearHandoff()
              setFile(undefined)
              setFileReset(fileReset + 1)
              setSample('')
              setResult(undefined)
              setRepairError('')
              setGeneratedReference('')
            }}><StableText message="Clear checkout check" /></button>
          )}
        </div>
        <p className={c.inputHelp}><StableText message="Compare a screenshot with an independent Testnet order. Both stay in your browser." /></p>
        <div id="checkout-examples" className={c.examplePicker + " " + c.checkoutPicker} role="group" aria-label={t("Synthetic Testnet checkout examples")} tabIndex={-1}>
          <small><StableText message="Synthetic examples · Testnet" /></small>
          <div>
            {Object.entries(checkoutPresets).map(([key, preset]) => (
              <button key={key} type="button" className={c.link} disabled={busy} aria-pressed={example === key}
                onClick={() => void loadSample(key as Preset)}>
                {key === 'stale' && <Play size={16} fill="currentColor" aria-hidden="true" />}
                <StableText message={preset.label} />
              </button>
            ))}
          </div>
        </div>
        {example !== 'upload' && <button type="button" className={c.secondary} disabled={busy}
          onClick={() => { setExample('upload'); setResult(undefined); setSample(''); setGeneratedReference(''); setRepairError('') }}>
          <StableText message="Use a screenshot" />
        </button>}
        <form className={c.qrForm} onSubmit={(event) => { event.preventDefault(); void check(reference, example === 'upload' ? undefined : sample) }}>
          {example === 'upload' && (
            <label>
              <StableText message="Checkout QR screenshot (PNG or JPEG)" />
              <input key={fileReset} type="file" accept="image/png,image/jpeg" disabled={busy} onChange={(event) => {
                setFile(event.currentTarget.files?.[0])
                setResult(undefined)
              }} />
            </label>
          )}
          {initialReference && example === 'upload' && <p>{t("Expected URI was copied from the log. Verify it against the order before checking the screenshot.")}</p>}
          <label>
            <StableText message="Expected order payment URI" />
            <textarea placeholder="zcash:…?amount=…" rows={3} value={reference} disabled={busy} onChange={(event) => {
              setReference(event.currentTarget.value)
              setResult(undefined)
              setRepairError('')
            }} />
          </label>
          <button type="submit" className={result ? c.secondary : c.primary} disabled={busy || !reference.trim() || (example === 'upload' && !file)}>
            <StableText message="Check displayed QR" /><ScanLine aria-hidden="true" />
          </button>
          {example !== 'upload' && (
            <div className={c.qrPreview}>
              <p><strong>{example === 'generated' ? t("Replacement QR") : t("Synthetic checkout · Do not pay")}</strong>
                {example === 'stale' && (showOrderA ? ' ' + t('· Order A · 0.15 TAZ') : ' ' + t('· Order B · 0.22 TAZ'))}</p>
              {example === 'stale' && (
                <button type="button" className={c.secondary} disabled={busy} onClick={() => {
                  const order = showOrderA ? orderB : orderA
                  setShowOrderA(!showOrderA)
                  setReference(order)
                  void check(order, sample)
                }}>{showOrderA ? t("Switch to Order B") : t("Replay from Order A")}</button>
              )}
              <img src={sample} alt={t("QR shown by checkout")} />
              <details>
                <summary>{t("Payment link shown by checkout")}<ChevronRight aria-hidden="true" /></summary>
                <code>{checkoutLink}</code>
              </details>
            </div>
          )}
        </form>
      </section>
      <section className={c.card} aria-label={t("Checkout QR result")}>
        <h2 className={c.step}><span aria-hidden="true">02</span><StableText message="Release result" /></h2>
        <div role="status" className={c.qrResult} data-status={result?.status}>
          {result ? (
            <>
              <div className={c.decision}>
                <h3 ref={verdict} tabIndex={-1} className={c.qrVerdict}><StatusIcon aria-hidden="true" />{t(headings[result.reason])}</h3>
                {result.status === 'BLOCK' && 'observed' in result && (
                  <p><strong>{t("BLOCK RELEASE")}</strong>{result.mismatches.includes('amount') && result.mismatches.includes('memo') ? ' ' + t('· AMOUNT & MEMO DRIFT') : ''}</p>
                )}
                {result.reason === 'ORDER_DIFFERS' && result.mismatches.includes('amount') && (
                  <dl className={c.amountPair}>
                    <div><dt>{t('Expected order')}</dt><dd>{term(result.expected, 'amount', t)}</dd></div>
                    <div><dt>{t('Encoded in QR')}</dt><dd>{term(result.observed, 'amount', t)}</dd></div>
                  </dl>
                )}
              </div>
              <p>{t(actions[result.reason])}</p>
              {repair && (
                <div className={c.repair}>
                  <p><strong>{t("Review recipient and amount for replacement")}</strong></p>
                  <p><strong>Testnet · {term(repair, 'amount', t)}</strong></p>
                  <p><code>{repair.recipient}</code></p>
                  <button type="button" className={c.primary} disabled={busy} onClick={() => void generate()}>{t("Generate corrected QR")}<ArrowRight aria-hidden="true" /></button>
                </div>
              )}
              {'scan' in result && <>
                <CheckoutDiff comparison={result} observedLabel={t('Encoded in QR')} />
                {result.scan.risk && <p><strong>{t("Scan risk.")}</strong>{' ' + t("Increase the displayed QR size or improve contrast, then test on the checkout camera.")}</p>}
                <details>
                  <summary>{t("Image and timing measurements")}<ChevronRight aria-hidden="true" /></summary>
                  <p>{t("QR version") + ' '}{result.scan.version} · {result.scan.modulePixels.toFixed(2)}{' ' + t("px/module · Weber contrast") + ' '}{result.scan.contrast?.toFixed(2) ?? 'unavailable'}</p>
                  <p>{t('Local check took {ms} ms. Manual baseline has not been measured for this check.', { ms: elapsed })}</p>
                </details>
              </>}
            </>
          ) : <div className={c.waiting}>
            <div aria-hidden="true"><QrCode size={56} /><ScanLine size={102} /></div>
            <p>{busy ? t("Working locally…") : t("Choose an example or add a screenshot to check the QR.")}</p>
          </div>}
        </div>
        {repairError && <p role="alert">{t(repairError)}</p>}
        {example === 'generated' && result?.status === 'PASS' && (
          <a className={c.secondary} href={sample} download="checkout-testnet-qr.png">{t("Download corrected QR")}</a>
        )}
      </section>
    </div>
  )
}
