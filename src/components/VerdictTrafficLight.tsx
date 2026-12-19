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
type Props = {
  audit: Audit
  issues: Finding[]
  hasCopy: boolean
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
  const urls = p.hasCopy && !secret ? p.audit.copy.match(/zcash:[^\s"'<>}\]]+/gi) : null
  const [image, setImage] = useState('')
  const title = secret
    ? 'Stop. Keep this log private'
    : !first || status === 'UNKNOWN'
      ? labels[status]
      : labels[status] + '. ' + (first.detail || rules[first.code][1])
  const description = secret
    ? 'The log may contain a secret. Remove it from the copy before sharing.'
    : first
      ? rules[first.code][2]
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
        {p.hasCopy && !secret && (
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
            <details key={f.code}>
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
            ? 'Go to input'
            : copied || 'Copy checked text'}
        {secret || !first ? <Copy /> : <ArrowRight />}
      </button>
      <div className={c.note}>
        {secret ? 'A separate copy preserves the original' : 'Local result · browser checks only'}
      </div>
      {urls?.length === 1 && p.audit.kind === 'Log' && (
        <button className={c.link} onClick={() => p.isolate(urls[0])}>
          Check payment URI separately
        </button>
      )}
      {p.audit.kind === 'ZIP-321' && !first && (
        <div className={c.stack}>
          <p>
            Anyone who can see the QR code can read the entire ZIP-321 URI, including the amount and memo. Verify the recipient before paying.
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
