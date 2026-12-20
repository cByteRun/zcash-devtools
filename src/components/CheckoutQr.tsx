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

function memoDisplay(terms: NonNullable<Terms>) {
  if (terms.memo === null) return terms.memoProblem || 'Absent'
  const bytes = Uint8Array.from(terms.memo, byte => byte.charCodeAt(0))
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  let content = hex
  try {
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    if (!/[\p{C}]/u.test(decoded)) content = JSON.stringify(decoded)
  } catch {
    // Binary memos are shown as hex.
  }
  return [terms.memoProblem, bytes.length + ' bytes', content || 'empty'].filter(Boolean).join(' · ')
}

const fields = [
  ['recipient', 'Recipient'], ['network', 'Network'], ['amount', 'Amount'],
  ['memo', 'Memo'], ['label', 'Label'], ['message', 'Message'],
] as const

function term(terms: Terms, field: typeof fields[number][0]) {
  if (!terms) return 'Unavailable'
  if (field === 'memo') return memoDisplay(terms)
  if (field === 'amount') return terms.amount === null ? 'Unspecified' : taz(terms.amount)
  if (field === 'network') return terms.network === 'test' ? 'Testnet' : 'Mainnet'
  return terms[field] ?? 'Absent'
}

export function CheckoutDiff({ comparison, observedLabel, expand = false }: {
  comparison: Comparison; observedLabel: string; expand?: boolean
}) {
  const { expected, observed, mismatches } = comparison
  const delta = expected?.amount != null && observed?.amount != null ? observed.amount - expected.amount : null
  return (
    <>
      {mismatches.length > 0 && <p>Different fields: {mismatches.join(', ')}</p>}
      {observed?.memoProblem && <p>{observed.memoProblem}. {observed.memoProblem.startsWith('Transparent')
        ? 'A transparent output exposes its amount on-chain and cannot carry the order memo.'
        : 'Correct the memo encoder before publishing the checkout.'}</p>}
      {observed && expected && (mismatches.includes('recipient') || mismatches.includes('network')) && (
        <p>Verify the recipient and network against the order before paying. A different recipient may receive the funds.</p>
      )}
      {delta !== null && delta !== 0n && (
        <p><strong>Amount drift</strong> · {delta > 0n ? '+' : ''}{taz(delta)} · Potential {delta < 0n ? 'underpayment' : 'overpayment'} of {taz(delta < 0n ? -delta : delta)}</p>
      )}
      {(expected || observed) && (
        <details open={expand && mismatches.length > 0}>
          <summary>Compare payment fields</summary>
          <table className={c.qrDiff}>
            <thead><tr><th scope="col">Field</th><th scope="col">Expected order</th><th scope="col">{observedLabel}</th></tr></thead>
            <tbody>{fields.map(([field, label]) => (
              <tr key={field} data-different={mismatches.includes(field)}>
                <th scope="row">{label}</th><td>{term(expected, field)}</td>
                <td>{term(observed, field)}{mismatches.includes(field) && <strong> · Differs</strong>}</td>
              </tr>
            ))}</tbody>
          </table>
        </details>
      )}
    </>
  )
}

export function CheckoutQr({ initialReference, clearHandoff }: { initialReference: string; clearHandoff: () => void }) {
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
  const checkButton = useRef<HTMLButtonElement>(null)
  const focusRecheck = useRef(false)
  useEffect(() => {
    if (busy || !window.matchMedia('(max-width: 900px)').matches) return
    if (result) {
      verdict.current?.focus({ preventScroll: true })
      verdict.current?.scrollIntoView({ block: 'start' })
    } else if (focusRecheck.current) checkButton.current?.focus()
    focusRecheck.current = false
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
      setSample(await localQr(reference.trim(), 'test'))
      setGeneratedReference(reference.trim())
      focusRecheck.current = true
      setExample('generated')
      setResult(undefined)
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
  return (
    <div className={c.grid}>
      <section className={c.card} aria-label="Checkout QR input">
        <div className={c.examplePicker} role="group" aria-label="Synthetic Testnet checkout examples" tabIndex={-1}>
          <small>Synthetic examples · Testnet</small>
          <div>
            {Object.entries(checkoutPresets).map(([key, preset]) => (
              <button key={key} type="button" className={c.link} disabled={busy} aria-pressed={example === key}
                onClick={() => void loadSample(key as Preset)}>{preset.label}</button>
            ))}
          </div>
        </div>
        <div className={c.heading}>
          <h2>Checkout QR</h2>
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
            }}>Clear checkout check</button>
          )}
        </div>
        <p className={c.inputHelp}>Compare a screenshot with an independent Testnet order. Both stay in your browser.</p>
        {example !== 'upload' && <button type="button" className={c.secondary} disabled={busy}
          onClick={() => { setExample('upload'); setResult(undefined); setSample(''); setGeneratedReference(''); setRepairError('') }}>
          Use a screenshot
        </button>}
        <form className={c.qrForm} onSubmit={(event) => { event.preventDefault(); void check(reference, example === 'upload' ? undefined : sample) }}>
          {example === 'upload' && (
            <label>
              Checkout QR screenshot (PNG or JPEG)
              <input key={fileReset} type="file" accept="image/png,image/jpeg" disabled={busy} onChange={(event) => {
                setFile(event.currentTarget.files?.[0])
                setResult(undefined)
              }} />
            </label>
          )}
          {initialReference && example === 'upload' && <p>Expected URI was copied from the log. Verify it against the order before checking the screenshot.</p>}
          <label>
            Expected order payment URI
            <textarea rows={3} value={reference} disabled={busy} onChange={(event) => {
              setReference(event.currentTarget.value)
              setResult(undefined)
              setRepairError('')
            }} />
          </label>
          <button type="submit" ref={checkButton} className={c.primary} disabled={busy || !reference.trim() || (example === 'upload' && !file)}>
            Check displayed QR
          </button>
          {example !== 'upload' && (
            <div className={c.qrPreview}>
              <p><strong>{example === 'generated' ? 'Replacement QR ready for recheck' : 'Synthetic checkout · Do not pay'}</strong>
                {example === 'stale' && (showOrderA ? ' · Order A · 0.15 TAZ' : ' · Order B · 0.22 TAZ')}</p>
              {example === 'stale' && (
                <button type="button" className={c.secondary} disabled={busy} onClick={() => {
                  const order = showOrderA ? orderB : orderA
                  setShowOrderA(!showOrderA)
                  setReference(order)
                  void check(order, sample)
                }}>{showOrderA ? 'Switch to Order B' : 'Replay from Order A'}</button>
              )}
              <img src={sample} alt="QR shown by checkout" />
              <details>
                <summary>Payment link shown by checkout</summary>
                <code>{checkoutLink}</code>
              </details>
            </div>
          )}
        </form>
      </section>
      <section className={c.card} aria-label="Checkout QR result">
        <h2>Release result</h2>
        <div role="status" className={c.qrResult} data-status={result?.status}>
          {result ? (
            <>
              <h3 ref={verdict} tabIndex={-1} className={c.qrVerdict}>{headings[result.reason]}</h3>
              {result.status === 'BLOCK' && 'observed' in result && (
                <p><strong>BLOCK RELEASE</strong>{result.mismatches.includes('amount') && result.mismatches.includes('memo') ? ' · AMOUNT & MEMO DRIFT' : ''}</p>
              )}
              <p>{actions[result.reason]}</p>
              {'scan' in result && <>
                <CheckoutDiff comparison={result} observedLabel="Encoded in QR" />
                {result.scan.risk && <p><strong>Scan risk.</strong> Increase the displayed QR size or improve contrast, then test on the checkout camera.</p>}
                <details>
                  <summary>Image and timing measurements</summary>
                  <p>QR version {result.scan.version} · {result.scan.modulePixels.toFixed(2)} px/module · Weber contrast {result.scan.contrast?.toFixed(2) ?? 'unavailable'}</p>
                  <p>Local check took {elapsed} ms. Manual baseline has not been measured for this check.</p>
                </details>
              </>}
            </>
          ) : <p>{busy ? 'Working locally…' : 'Choose an example or add a screenshot to check the QR.'}</p>}
        </div>
        {repair && (
          <details>
            <summary>Review recipient and amount for replacement</summary>
            <p><strong>Testnet · {term(repair, 'amount')}</strong></p>
            <p><code>{repair.recipient}</code></p>
            <button type="button" className={c.primary} disabled={busy} onClick={() => void generate()}>Generate corrected QR</button>
          </details>
        )}
        {repairError && <p role="alert">{repairError}</p>}
        {example === 'generated' && result?.status === 'PASS' && (
          <a className={c.secondary} href={sample} download="checkout-testnet-qr.png">Download corrected QR</a>
        )}
      </section>
    </div>
  )
}
