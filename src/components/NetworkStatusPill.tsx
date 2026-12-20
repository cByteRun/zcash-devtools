import { useTranslation } from '../i18n'
import { useState, useRef, useEffect } from 'react'
import alternates from '../../config/alternates.json'
import { alternateHealth, network } from '../api'
import { networkEvidence, rules, type Network, type NetResult } from '../../shared/contracts'
import servers from '../../config/servers.json'
import { Banner } from './VerdictTrafficLight'
import c from '../App.module.css'
type Props = {
  net: Network
  result?: NetResult
  checked: (result: NetResult) => void
  startWithTransaction: boolean
  preferComparison: boolean
}
function verifiedTiming(row: NetResult, source: string) {
  const { height, rpcMs, branch, lag, latency } = row
  return row.source === source && typeof height === 'number' && Number.isSafeInteger(height) && height > 0 &&
    typeof rpcMs === 'number' && rpcMs >= 0 && rpcMs <= latency && latency < 60000 &&
    /^[a-f0-9]{8}$/.test(branch ?? '') && typeof lag === 'number' && Number.isSafeInteger(lag) && lag <= 10
}

export function NetworkStatusPill({ net, result, checked, startWithTransaction, preferComparison }: Props) {
  const t = useTranslation()
  const [tx, setTx] = useState(startWithTransaction),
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
  const comparedAt = useRef(0)
  const [checks, setChecks] = useState<NetResult[]>([])
  useEffect(() => {
    if (!checks.length) return
    const expiry = setTimeout(() => setChecks([]), Math.max(0, 60000 - (performance.now() - comparedAt.current)))
    return () => clearTimeout(expiry)
  }, [checks])
  async function compareServers() {
    setBusy(true)
    setChecks([])
    const started = performance.now()
    comparedAt.current = started
    const responses = await Promise.allSettled([network(net), alternateHealth(net)])
    if (!live.current) return
    const rows = responses.map((response, index): NetResult => {
      const source = index === 0 ? host : alternates[net]
      if (response.status === 'rejected') return { source, latency: 0, code: 'RPC_ERROR' }
      const row = response.value
      if (!row || (row.code && !Object.hasOwn(rules, row.code)) ||
          (!row.code && (!verifiedTiming(row, source) || performance.now() - started >= 60000)))
        return { source, code: 'INSUFFICIENT_DATA', latency: 0 }
      return row
    })
    checked(rows[0])
    setChecks(rows)
    setBusy(false)
  }
  const fastest = checks.filter(row => !row.code).sort((a, b) => a.rpcMs! - b.rpcMs!)[0]
  async function request() {
    setBusy(true)
    setChecks([])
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
      <h2>{tx ? t("Transaction status") : preferComparison ? t("Compare public Zcash servers") : t("Check Zcash server")}</h2>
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
                t(obs.tx
                  ? {
                      MINED: 'Included in a block',
                      OFF_CHAIN: 'Block is off-chain',
                      MEMPOOL: 'Waiting for inclusion',
                      UNKNOWN: 'Unknown status',
                    }[obs.tx]
                  : 'No response')
              }
            >
              {t("Reported by") + ' '}{obs.source}{obs.tx === 'MINED' ? ' · ' + t('height {height}', { height: obs.height ?? '–' }) : ''}{t(". Verify the recipient and amount against your order separately.")}
            </Banner>
          )}
          <label>
            {t("Transaction ID")}
            <input
              className={c.tx}
              autoComplete="off"
              spellCheck={false}
              placeholder={t("64 hexadecimal characters")}
              value={id}
              onChange={(e) => {
                setId(e.target.value.trim())
                setConsent(false)
                setObs(undefined)
              }}
            />
          </label>
          <p>
            {t('If your wallet says it sent the payment, enter its transaction ID. Vercel and {host} receive it only when you agree and request the status.', { host })}
          </p>
          <label className={c.check}>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            {t("I consent to sending this transaction ID once")}
          </label>
          <button
            className={c.primary}
            disabled={busy || !consent || !/^[a-f\d]{64}$/i.test(id)}
            onClick={request}
          >
            {busy ? t("Requesting…") : t("Get status")}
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
            {t("Back to server check")}
          </button>
        </>
      ) : (
        <>
          {result && !preferComparison ? (
            <>
              <Banner
                status={result.code ? rules[result.code][0] : 'PASS'}
                title={t(result.code ? rules[result.code][1] : 'Server verification passed')}
              >
                {t(result.code
                  ? (result.evidence ? networkEvidence[result.evidence] : rules[result.code][2])
                  : 'The block hash matches the references. The protocol branch matches the block height.')}
              </Banner>
              {Object.entries({
                'Server height': result.height,
                'Protocol branch': result.branch,
                'Blocks behind': result.lag,
                'API response time': result.latency ? t('{ms} ms', { ms: result.latency }) : undefined,
                [t('Fallback · {source}', { source: result.fallbackSource ?? host })]: result.fallbackHeight,
              })
                .filter(([, x]) => x !== undefined)
                .map(([k, x]) => (
                  <div className={c.row} key={k}>
                    {t(k)}
                    <strong>{x}</strong>
                  </div>
                ))}
            </>
          ) : (
            <p>
              {t("Check whether the server responds and agrees with independent sources. Select the network in the input panel.")}
            </p>
          )}
          <div className={c.info}>
            {t("The service receives your IP address, network, and server ID. Your log, address, and payment URI stay in your browser.")}
          </div>
          {!preferComparison && <button className={c.primary} disabled={busy} onClick={request}>
            {busy ? t("Verifying…") : result ? t("Verify network again") : t("Allow server check")}
          </button>}
          <button className={preferComparison ? c.primary : c.secondary} disabled={busy} onClick={compareServers}>
            {busy && preferComparison ? t("Comparing…") : t("Compare public servers")}
          </button>
          <small>{host}{' ' + t("and") + ' '}{alternates[net]}{' ' + t("· RPC time covers the initial height and info requests from the API server.")}</small>
          {checks.length > 0 && <>
            <table className={c.matrix} aria-label={t("Public server comparison")}>
              <thead><tr><th>{t("Target")}</th><th>{t("Chain state")}</th><th>RPC</th><th>{t("Verification")}</th></tr></thead>
              <tbody>{checks.map((row, index) => <tr key={index}>
                <th>{(index === 0 ? host : alternates[net]) + ':443'}</th>
                <td>{row.height !== undefined ? t('Height {height}', { height: row.height }) : t("Height unavailable")}
                  {row.branch && <small>{' ' + t("· Branch") + ' '}{row.branch}</small>}
                </td>
                <td>{row.rpcMs !== undefined ? t('{ms} ms', { ms: row.rpcMs }) : t("Unavailable")}</td>
                <td>{row.code ? t(rules[row.code][1]) : 'PASS'}
                  {row.evidence && <small> · {t(networkEvidence[row.evidence])}</small>}
                  {row.fallbackHeight && <small> · HTTPS {row.fallbackSource ?? row.source} {row.fallbackHeight}</small>}
                </td>
              </tr>)}</tbody>
            </table>
            <p role="status">{fastest
              ? t('Fastest verified response · {source} · height {height} · {ms} ms', { source: fastest.source, height: fastest.height!, ms: fastest.rpcMs! })
              : t("Neither server completed independent verification")}</p>
          </>}
          <button className={c.link} disabled={busy} onClick={() => setTx(true)}>
            {t("Check transaction status →")}
          </button>
        </>
      )}
    </div>
  )
}
