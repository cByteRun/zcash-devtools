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
  BLOCK: 'Стоп',
  UNKNOWN: 'Недостаточно данных',
  WARN: 'Проверьте',
  PASS: 'Проверки пройдены',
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
      <h2>Результат</h2>
      <div className={c.empty}>
        <div className={c.radar}>
          <ShieldCheck size={60} strokeWidth={1.6} />
        </div>
        <h3>Что проверит ZecShield Guard?</h3>
        <ul>
          {[
            'Риск раскрытия ключей и адресов',
            'Ошибки суммы и формата платежа',
            'Совместимость адреса с сетью',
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
        Бесплатно и без регистрации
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
    ? 'Стоп. Не публикуйте лог'
    : !first || status === 'UNKNOWN'
      ? labels[status]
      : labels[status] + '. ' + (first.detail || rules[first.code][1])
  const description = secret
    ? 'В логе есть признак секрета. Уберите его из копии до публикации.'
    : first
      ? rules[first.code][2]
      : 'По поддерживаемым правилам проблем не найдено. Перед публикацией ещё раз просмотрите текст.'
  async function action() {
    if (secret) return p.mask()

    if (first) return p.edit(first.line)
    try {
      await navigator.clipboard.writeText(p.audit.copy)
      setCopied('Текст скопирован')
    } catch {
      setCopied('Выделите текст в поле и скопируйте вручную')
    }
  }
  return (
    <>
      <div className={c.heading}>
        <h2>Результат</h2>
        <small>
          {p.audit.kind} · {p.audit.elapsed} мс
        </small>
      </div>
      <Banner status={status} title={title}>
        {description}
      </Banner>
      <div className={c.findings}>
        {p.hasCopy && !secret && (
          <div className={c.checked}>
            <CircleCheck />
            Ключ скрыт в копии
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
                    {f.line ? 'Строка ' + f.line + ' · ' : ''}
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
              Известные признаки ключей не обнаружены
            </div>
            <div className={c.checked}>
              <CircleCheck />
              Локальная проверка завершена
            </div>
          </>
        )}
      </div>
      <button className={c.primary} onClick={action}>
        {secret
          ? 'Создать копию с маской'
          : first
            ? 'Перейти к данным'
            : copied || 'Скопировать проверенный текст'}
        {secret || !first ? <Copy /> : <ArrowRight />}
      </button>
      <div className={c.note}>
        {secret ? 'Оригинал останется без изменений' : 'Локальный результат · без RPC и AI'}
      </div>
      {urls?.length === 1 && p.audit.kind === 'Лог' && (
        <button className={c.link} onClick={() => p.isolate(urls[0])}>
          Проверить ссылку отдельно
        </button>
      )}
      {p.audit.kind === 'ZIP-321' && !first && (
        <div className={c.stack}>
          <p>
            ZIP-321 задаёт формат запроса. QR раскроет всю ссылку, включая сумму и memo, каждому, кто его
            видит. Проверьте получателя перед оплатой.
          </p>
          {image === 'error' ? (
            <p role="alert">Ссылка не помещается в QR или не прошла повторную проверку.</p>
          ) : image ? (
            <>
              <img className={c.qr} src={image} alt="QR проверенной платёжной ссылки" />
              <a download="zcash-payment.png" href={image}>
                Сохранить QR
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
              Создать QR локально
            </button>
          )}
        </div>
      )}
      {p.remote && (
        <button className={c.link} onClick={p.openNetwork}>
          Сеть отдельно · {p.remote.code ? rules[p.remote.code][1] : 'Сверка пройдена'}
        </button>
      )}
      {first && !p.offline ? (
        <button className={c.bottom} onClick={p.openReport}>
          <FileText />
          Разбор от Overpay AI<small>По желанию</small>
          <ChevronRight />
        </button>
      ) : (
        <button className={c.bottom} onClick={p.openRules}>
          <LockKeyhole />
          Что проверено?
          <ChevronRight />
        </button>
      )}
    </>
  )
}
