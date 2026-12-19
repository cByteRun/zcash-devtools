import { LockKeyhole, ChevronRight, Code2, RefreshCw, ScanLine, Server } from 'lucide-react'
import type { Audit, Network } from '../../shared/contracts'

import c from '../App.module.css'

type Props = {
  offline: boolean
  text: string
  original: boolean
  net: Network
  busy: boolean
  result: Audit | null

  error: string
  change: (s: string) => void
  restore: () => void
  clear: () => void
  run: () => void

  network: () => void
  choose: (v: Network) => void
}
export function PreflightInput(p: Props) {
  const protectedText = p.busy || !!p.result?.masked || p.result?.kind === 'Ошибка'
  const label = p.original ? 'Копия с маской' : (p.result?.kind ?? 'Ввод')
  return (
    <section className={c.card}>
      <div className={c.heading}>
        <h2>Данные для проверки</h2>
        {(p.text || p.original) && (
          <button className={c.link} onClick={p.clear}>
            Очистить
          </button>
        )}
      </div>
      <p className={c.inputHelp}>Лог приложения, адрес или ZIP-321 · до 256 КиБ</p>
      <div className={c.editor}>
        <div className={c.toolbar}>
          <Code2 size={19} />
          <span>{label}</span>
          {p.original && (
            <button className={c.link} onClick={p.restore}>
              К оригиналу
            </button>
          )}
          <select
            aria-label="Сеть адреса"
            value={p.net}
            onChange={(e) => p.choose(e.target.value as Network)}
          >
            <option value="main">Mainnet</option>
            <option value="test">Testnet</option>
          </select>
        </div>
        {protectedText ? (
          <div className={c.preview} aria-label="Защищённый просмотр">
            {(p.result?.copy ?? '')
              .split('\n')
              .slice(0, 100)
              .map((l, i) => (
                <div key={i}>
                  <span>{i + 1}</span>
                  <code className={p.result?.issues.some((f) => f.line === i + 1) ? c.mark : ''}>
                    {l.replaceAll('[REDACTED_ZEC_KEY]', '••••••••')}
                  </code>
                </div>
              ))}
            {(p.result?.copy ?? '').split('\n').length > 100 && <p>Показаны первые 100 строк</p>}
          </div>
        ) : (
          <textarea
            id="source"
            aria-label="Лог, адрес или платёжная ссылка"
            spellCheck={false}
            autoCorrect="off"
            autoComplete="off"
            autoCapitalize="off"
            value={p.text}
            onChange={(e) => p.change(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') p.run()
            }}
            placeholder={'Вставьте лог, адрес Zcash или ссылку zcash:…'}
          />
        )}
        <div className={c.hint}>
          {protectedText ? 'Просмотр с маской' : 'Не вставляйте настоящие ключи или seed-фразу.'}
        </div>
      </div>
      <div className={c.local}>
        <LockKeyhole size={19} />
        Текст остаётся в этой вкладке
      </div>
      {p.error && (
        <p role="alert" className={c.error}>
          {p.error}
        </p>
      )}
      <button className={p.result ? c.secondary : c.primary} disabled={p.busy} onClick={p.run}>
        {p.busy
          ? 'Проверяем…'
          : p.original
            ? 'Проверить копию'
            : p.result
              ? 'Проверить ещё раз'
              : 'Проверить'}
        {p.result ? <RefreshCw /> : <ScanLine />}
      </button>
      <button className={c.bottom} disabled={p.offline} onClick={p.network}>
        <Server /> Проверить сеть <small>{p.offline ? 'Нужна веб-версия' : 'По желанию'}</small>
        <ChevronRight />
      </button>
    </section>
  )
}
