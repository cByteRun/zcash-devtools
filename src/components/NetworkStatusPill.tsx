import { useState, useRef, useEffect } from 'react'
import { network } from '../api'
import { rules, type Network, type NetResult } from '../../shared/contracts'
import servers from '../../config/servers.json'
import { Banner } from './VerdictTrafficLight'
import c from '../App.module.css'
type Props = { net: Network; result?: NetResult; checked: (result: NetResult) => void }
export function NetworkStatusPill({ net, result, checked }: Props) {
  const [tx, setTx] = useState(false),
    [id, setId] = useState(''),
    [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(false),
    [obs, setObs] = useState<NetResult>()
  const live = useRef(true)
  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
    }
  }, [])
  const host = servers[net]
  async function request() {
    setBusy(true)
    const v = await network(net, tx ? id : undefined).catch((): NetResult => ({
      source: host,
      latency: 0,
      code: 'RPC_ERROR',
    }))
    if (!live.current) return
    if (tx) {
      setObs(v)
      setId('')
      setConsent(false)
    } else checked(v)
    setBusy(false)
  }
  const source = net === 'main' ? 'Mainnet' : 'Testnet'
  return (
    <div className={c.stack}>
      <h2>{tx ? 'Статус транзакции' : 'Проверить сервер Zcash'}</h2>
      <div className={c.row}>
        <strong>{source}</strong>
        <code>{host}</code>
      </div>
      {tx ? (
        <>
          {obs && (
            <Banner
              status={obs.tx === 'MINED' ? 'PASS' : 'UNKNOWN'}
              title={
                obs.tx
                  ? {
                      MINED: 'Включена в блок',
                      OFF_CHAIN: 'Блок вне основной цепи',
                      MEMPOOL: 'Ожидает включения',
                      UNKNOWN: 'Статус неизвестен',
                    }[obs.tx]
                  : 'Нет ответа'
              }
            >
              По данным одного узла{obs.tx === 'MINED' ? ' · высота ' + obs.height : ''}. Не подтверждает
              оплату отчёта.
            </Banner>
          )}
          <label>
            Идентификатор транзакции
            <input
              className={c.tx}
              autoComplete="off"
              spellCheck={false}
              placeholder="64 шестнадцатеричных символа"
              value={id}
              onChange={(e) => {
                setId(e.target.value.trim())
                setConsent(false)
                setObs(undefined)
              }}
            />
          </label>
          <p>
            Vercel и {host} увидят идентификатор. Не вставляйте ключи. Запрос не уйдёт на другие узлы.
          </p>
          <label className={c.check}>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            Разрешаю передать этот txid один раз
          </label>
          <button
            className={c.primary}
            disabled={busy || !consent || !/^[a-f\d]{64}$/i.test(id)}
            onClick={request}
          >
            {busy ? 'Запрашиваем…' : 'Узнать статус'}
          </button>
          <button
            className={c.link}
            onClick={() => {
              setTx(false)
              setConsent(false)
              setId('')
              setObs(undefined)
            }}
          >
            К проверке сервера
          </button>
        </>
      ) : (
        <>
          {result ? (
            <>
              <Banner
                status={result.code ? rules[result.code][0] : 'PASS'}
                title={result.code ? rules[result.code][1] : 'Сервер прошёл сверку'}
              >
                {result.code
                  ? rules[result.code][2]
                  : 'Хеш совпал с эталонами. Ветвь соответствует высоте блока.'}
              </Banner>
              {Object.entries({
                'Высота сервера': result.height,
                Ветвь: result.branch,
                'Отставание в блоках': result.lag,
                'Ответ API': result.latency ? result.latency + ' мс' : undefined,
                ['Резерв · ' + result.source]: result.fallbackHeight,
              })
                .filter(([, x]) => x !== undefined)
                .map(([k, x]) => (
                  <div className={c.row} key={k}>
                    {k}
                    <strong>{x}</strong>
                  </div>
                ))}
            </>
          ) : (
            <p>
              Узнайте, отвечает ли сервер и совпадает ли его состояние с независимыми источниками. Сеть
              можно выбрать в поле ввода.
            </p>
          )}
          <div className={c.info}>
            Сервис увидит ваш IP, выбранную сеть и ID сервера. Лог, адрес и ссылка останутся в браузере.
          </div>
          <button className={c.primary} disabled={busy} onClick={request}>
            {busy ? 'Сверяем данные…' : result ? 'Повторить сверку сети' : 'Разрешить проверку сервера'}
          </button>
          <button className={c.link} disabled={busy} onClick={() => setTx(true)}>
            Проверить статус транзакции →
          </button>
        </>
      )}
    </div>
  )
}
