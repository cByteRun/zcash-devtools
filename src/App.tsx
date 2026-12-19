import { useRef, useState, useEffect } from 'react'
import { ArrowLeft, ChevronRight, FileText, LockKeyhole, X } from 'lucide-react'
import { priority, type Audit, type NetResult, type Network, type Finding } from '../shared/contracts'
import { MAX, order } from './engine/decide'
import LocalWorker from './preflight.worker?worker&inline'

import { PreflightInput } from './components/PreflightInput'
import { Empty, VerdictTrafficLight } from './components/VerdictTrafficLight'
import { NetworkStatusPill } from './components/NetworkStatusPill'
import { IncidentReportCard } from './components/IncidentReportCard'
import c from './App.module.css'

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
type Panel = 'result' | 'network' | 'report' | 'rules'
export default function App() {
  const offline = typeof location !== 'undefined' && location.protocol === 'file:'
  const [text, setText] = useState(''),
    [original, setOriginal] = useState(''),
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
    setPanel(view)
    requestAnimationFrame(() => {
      if (window.innerWidth <= 900) right.current?.scrollIntoView({ block: 'start' })
      right.current?.focus({ preventScroll: true })
    })
  }
  function reset(value: string) {
    cancel()
    setText(value)
    setAudit(null)
    setError('')
    setBusy(false)

    setRemote(undefined)
    setPanel('result')
  }
  function execute(value: string, network: Network) {
    cancel()
    if (!value.trim() || new TextEncoder().encode(value).length > MAX) {
      setError(
        value.trim()
          ? 'Предел — 256 КиБ. Вставьте меньший фрагмент.'
          : 'Вставьте лог, адрес или платёжную ссылку.',
      )
      return
    }
    setBusy(true)
    setError('')
    setAudit(null)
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
          : { issues: [{ code: 'WORKER_ERROR' }], kind: 'Ошибка', masked: 0, copy: '', elapsed: 0 },
      )
      open('result')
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
  function edit(line = 1) {
    if (audit?.kind === 'Ошибка') {
      reset('')
      return
    }
    const textarea = document.querySelector<HTMLTextAreaElement>('#source')
    const start = text
      .split('\n')
      .slice(0, line - 1)
      .reduce((s, l) => s + l.length + 1, 0)
    textarea?.focus()
    textarea?.setSelectionRange(
      start,
      text.indexOf('\n', start) < 0 ? text.length : text.indexOf('\n', start),
    )
  }
  const issues: Finding[] = [...(audit?.issues ?? [])]
  issues.sort(order)
  return (
    <>
      <header className={c.header}>
        <div className={c.wrap}>
          <div className={c.brand}>
            <img src="/guard.svg" alt="" />
            ZecShield Guard
          </div>
          <span className={c.subtitle}>Privacy CI for Zcash Payments</span>
          <span className={c.private}>
            <LockKeyhole size={19} />В браузере
          </span>
          <button onClick={() => open('rules')} aria-label="Правила проверки">
            <FileText size={21} />
            <span>Правила проверки</span>
            <ChevronRight size={18} />
          </button>
        </div>
      </header>
      <main className={c.wrap}>
        <div className={c.hero}>
          <div>
            <h1>Проверка платежей Zcash</h1>
            <p>
              Проверьте лог, адрес или платёжную ссылку до выпуска приложения. Данные анализируются
              локально.
            </p>
          </div>
          <Layers />
        </div>
        <div className={c.grid}>
          <PreflightInput
            {...{ text, busy, net, error }}
            original={!!original}
            result={audit}
            change={reset}
            run={() => execute(text, net)}
            clear={() => {
              reset('')
              setOriginal('')
            }}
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
            aria-label="Результаты и дополнительные проверки"
          >
            {panel !== 'result' && (
              <div className={c.nav}>
                <button onClick={() => open('result')}>
                  <ArrowLeft size={20} />К результату
                </button>
                <button aria-label="Закрыть" onClick={() => open('result')}>
                  <X />
                </button>
              </div>
            )}
            {panel === 'result' &&
              (busy ? (
                <div role="status" className={c.empty}>
                  Проверяем локально…
                </div>
              ) : audit ? (
                <VerdictTrafficLight
                  key={runId.current}
                  audit={audit}
                  isolate={(uri) => {
                    reset(uri)
                    execute(uri, net)
                  }}
                  hasCopy={!!original}
                  remote={remote}
                  offline={offline}
                  net={net}
                  {...{ issues, mask, edit }}
                  openReport={() => open('report')}
                  openNetwork={() => open('network')}
                  openRules={() => open('rules')}
                />
              ) : (
                <Empty />
              ))}
            {panel === 'network' && (
              <NetworkStatusPill key={net} net={net} result={remote} checked={setRemote} />
            )}
            {panel === 'report' && (
              <IncidentReportCard
                close={() => open('result')}
                flags={issues.map(({ code }) => ({ code, priority: priority(code) }))}
              />
            )}
            {panel === 'rules' && (
              <div className={c.stack}>
                <h2>Правила проверки · v1</h2>
                <p>
                  Сначала устраняйте риск раскрытия секрета. Затем исправьте ссылку и повторите проверку.
                  Копия с маской может по-прежнему содержать адреса.
                </p>
                <details open>
                  <summary>Приватность · C01–C04</summary>
                  <p>
                    Ищем известные форматы ключей, поля с секретами и метаданные. Совместное появление
                    адресов не доказывает общего владельца. Неизвестные форматы можно пропустить.
                  </p>
                </details>
                <details>
                  <summary>Платежи · C05–C12</summary>
                  <p>
                    ZIP-320 относится к TEX. ZIP-321 не скрывает реквизиты. Один получатель, до 8 знаков
                    суммы, memo до 512 байт. Проверяем структуру адреса и сеть. После NU8 нельзя
                    увеличивать суммарный баланс Sapling. По адресу неизвестны входы платежа.
                  </p>
                  {[320, 321, 316, 219].map((n) => (
                    <a key={n} href={'https://zips.z.cash/zip-0' + n} target="_blank" rel="noreferrer">
                      ZIP-{n} ↗{' '}
                    </a>
                  ))}
                </details>
                <details>
                  <summary>Сеть и отчёт · C13–C16</summary>
                  <p>
                    Сверка сети показана отдельно и не меняет локальное решение. Для неё нужны два
                    независимых эталона. Статус txid запрашивается отдельно. Доступ к отчёту зависит от
                    платёжного сервиса и сессии (до 12 часов). Данные заказа могут сохраняться у
                    поставщиков.
                  </p>
                </details>
                <p>
                  Источники тестов и границы измерений описаны в документации проекта. Проверка не
                  гарантирует анонимность.
                </p>
              </div>
            )}
          </section>
        </div>
        <footer>
          <span>ZecShield Guard · {offline ? 'Автономная версия' : 'Правила v1'}</span>
          {!offline && (
            <button onClick={() => open('report')}>
              Мой отчёт Overpay <ChevronRight size={16} />
            </button>
          )}
        </footer>
      </main>
    </>
  )
}
