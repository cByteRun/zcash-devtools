import { useState } from 'react'
import { inspectCheckoutQr, maxQrBytes, maxQrPixels } from '../engine/checkoutQr'
import { localQr } from '../engine/zip321Builder'
import orderFixture from '../../tests/fixtures/checkout-order.txt?raw'
import c from '../App.module.css'

const orderB = orderFixture.trim()
const orderA = orderB.replace('amount=0.0005', 'amount=0.01')
type Example = 'stale' | 'correct' | 'upload'
type Result = ReturnType<typeof inspectCheckoutQr>
const imageError = { status: 'UNKNOWN', reason: 'UNREADABLE_QR' } as const
const headings = {
  UNREADABLE_QR: 'Unknown. QR could not be read',
  INVALID_PAYMENT: 'Stop. Invalid Testnet payment QR',
  INVALID_ORDER: 'Unknown. Expected order could not be checked',
  ORDER_DIFFERS: 'Stop. QR belongs to different payment terms',
  ORDER_MATCHES: 'Pass. QR matches the order',
}
const actions = {
  UNREADABLE_QR: 'Use a clear crop of the checkout QR and recheck.',
  INVALID_PAYMENT: 'Render a valid Testnet payment link in the checkout QR and recheck.',
  INVALID_ORDER: 'Enter a valid Testnet payment URI from the expected order and recheck.',
  ORDER_DIFFERS: 'Regenerate the checkout QR when the order changes, then recheck.',
  ORDER_MATCHES: 'The decoded QR agrees with the expected recipient, amount, and memo.',
}

export function CheckoutQr() {
  const [example, setExample] = useState<Example>('upload')
  const [reference, setReference] = useState('')
  const [sample, setSample] = useState('')
  const [showOrderA, setShowOrderA] = useState(false)
  const checkoutLink = showOrderA ? orderA : orderB
  const [file, setFile] = useState<File>()
  const [result, setResult] = useState<Result>()
  const [busy, setBusy] = useState(false)

  async function loadSample(next: 'stale' | 'correct') {
    setBusy(true)
    setResult(undefined)
    try {
      setSample(await localQr(next === 'stale' ? orderA : orderB, 'test'))
      setShowOrderA(next === 'stale')
      setReference(next === 'stale' ? orderA : orderB)
      setFile(undefined)
      setExample(next)
    } catch {
      setResult(imageError)
    } finally {
      setBusy(false)
    }
  }

  async function check(form: HTMLFormElement) {
    setBusy(true)
    setResult(undefined)
    try {
      const image = example === 'upload'
        ? file && file.size <= maxQrBytes && await createImageBitmap(file)
        : form.querySelector('img')
      if (!image) throw Error('image')
      try {
        const width = image instanceof ImageBitmap ? image.width : image.naturalWidth
        const height = image instanceof ImageBitmap ? image.height : image.naturalHeight
        if (!width || !height || width * height > maxQrPixels) throw Error('dimensions')
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext('2d')
        if (!context) throw Error('canvas')
        context.drawImage(image, 0, 0)
        setResult(inspectCheckoutQr(context.getImageData(0, 0, width, height).data, width, height, reference))
      } finally {
        if (image instanceof ImageBitmap) image.close()
      }
    } catch {
      setResult(imageError)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={c.grid}>
      <section className={c.card} aria-label="Checkout QR input">
        <h2>Checkout QR</h2>
        <p>Compare the QR shown to a buyer with the expected Testnet order. Images and payment links stay in your browser.</p>
        <div className={c.qrExamples} aria-label="Checkout QR examples">
          <button type="button" className={c.secondary} disabled={busy} aria-pressed={example === 'stale'}
            onClick={() => void loadSample('stale')}>Stale QR after order change</button>
          <button type="button" className={c.secondary} disabled={busy} aria-pressed={example === 'correct'}
            onClick={() => void loadSample('correct')}>Correct checkout QR</button>
          <button type="button" className={c.secondary} disabled={busy} aria-pressed={example === 'upload'}
            onClick={() => { setExample('upload'); setReference(''); setResult(undefined) }}>Use a screenshot</button>
        </div>
        <form className={c.qrForm} onSubmit={(event) => { event.preventDefault(); void check(event.currentTarget) }}>
          {example === 'upload' ? (
            <label>
              Checkout QR screenshot (PNG or JPEG)
              <input type="file" accept="image/png,image/jpeg" disabled={busy} onChange={(event) => {
                setFile(event.currentTarget.files?.[0])
                setResult(undefined)
              }} />
            </label>
          ) : (
            <div className={c.qrPreview}>
              <p><strong>Synthetic Testnet checkout</strong> · {showOrderA ? 'Order A · 0.01 TAZ' : 'Order B · 0.0005 TAZ'}</p>
              {showOrderA && (
                <button type="button" className={c.secondary} disabled={busy} onClick={() => {
                  setShowOrderA(false)
                  setReference(orderB)
                  setResult(undefined)
                }}>Switch to Order B</button>
              )}
              <img src={sample} width={168} height={168} alt="QR shown by checkout" />
              <details>
                <summary>Payment link shown by checkout</summary>
                <code>{checkoutLink}</code>
              </details>
            </div>
          )}
          <label>
            Expected order payment URI
            <textarea rows={2} value={reference} disabled={busy} onChange={(event) => {
              setReference(event.currentTarget.value)
              setResult(undefined)
            }} />
          </label>
          <button type="submit" className={c.primary} disabled={busy || !reference.trim() || (example === 'upload' && !file)}>
            Check displayed QR
          </button>
        </form>
      </section>
      <section className={c.card} aria-label="Checkout QR result">
        <h2>Release result</h2>
        <div role="status" className={c.qrResult} data-status={result?.status}>
          {result ? (
            <>
              <h3>{headings[result.reason]}</h3>
              {result.reason === 'ORDER_DIFFERS' && <p>Different fields: {result.mismatches.join(', ')}</p>}
              <p>{actions[result.reason]}</p>
            </>
          ) : <p>{busy ? 'Reading checkout QR…' : 'Choose an example or add a screenshot to check the QR.'}</p>}
        </div>
        {result?.reason === 'ORDER_DIFFERS' && example === 'stale' && (
          <button type="button" className={c.secondary} disabled={busy}
            onClick={() => void loadSample('correct')}>Update QR for Order B</button>
        )}
      </section>
    </div>
  )
}
