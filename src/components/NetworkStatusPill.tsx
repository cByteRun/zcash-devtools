import { useState, useRef, useEffect } from 'react'
import { network } from '../api'
import { rules, type Network, type NetResult } from '../../shared/contracts'
import servers from '../../config/servers.json'
import { Banner } from './VerdictTrafficLight'
import c from '../App.module.css'
type Props = {
  net: Network
  result?: NetResult
  checked: (result: NetResult) => void
  startWithTransaction: boolean
}
export function NetworkStatusPill({ net, result, checked, startWithTransaction }: Props) {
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
      <h2>{tx ? 'Transaction status' : 'Check Zcash server'}</h2>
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
                      MINED: 'Included in a block',
                      OFF_CHAIN: 'Block is off-chain',
                      MEMPOOL: 'Waiting for inclusion',
                      UNKNOWN: 'Unknown status',
                    }[obs.tx]
                  : 'No response'
              }
            >
              Reported by {obs.source}{obs.tx === 'MINED' ? ' · height ' + obs.height : ''}. Verify the recipient and amount against your order separately.
            </Banner>
          )}
          <label>
            Transaction ID
            <input
              className={c.tx}
              autoComplete="off"
              spellCheck={false}
              placeholder="64 hexadecimal characters"
              value={id}
              onChange={(e) => {
                setId(e.target.value.trim())
                setConsent(false)
                setObs(undefined)
              }}
            />
          </label>
          <p>
            If your wallet says it sent the payment, enter its transaction ID. Vercel and {host} receive it only when you agree and request the status.
          </p>
          <label className={c.check}>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            I consent to sending this transaction ID once
          </label>
          <button
            className={c.primary}
            disabled={busy || !consent || !/^[a-f\d]{64}$/i.test(id)}
            onClick={request}
          >
            {busy ? 'Requesting…' : 'Get status'}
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
            Back to server check
          </button>
        </>
      ) : (
        <>
          {result ? (
            <>
              <Banner
                status={result.code ? rules[result.code][0] : 'PASS'}
                title={result.code ? rules[result.code][1] : 'Server verification passed'}
              >
                {result.code
                  ? rules[result.code][2]
                  : 'The block hash matches the references. The protocol branch matches the block height.'}
              </Banner>
              {Object.entries({
                'Server height': result.height,
                'Protocol branch': result.branch,
                'Blocks behind': result.lag,
                'API response time': result.latency ? result.latency + ' ms' : undefined,
                ['Fallback · ' + result.source]: result.fallbackHeight,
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
              Check whether the server responds and agrees with independent sources. Select the network in the input panel.
            </p>
          )}
          <div className={c.info}>
            The service receives your IP address, network, and server ID. Your log, address, and payment URI stay in your browser.
          </div>
          <button className={c.primary} disabled={busy} onClick={request}>
            {busy ? 'Verifying…' : result ? 'Verify network again' : 'Allow server check'}
          </button>
          <button className={c.link} disabled={busy} onClick={() => setTx(true)}>
            Check transaction status →
          </button>
        </>
      )}
    </div>
  )
}
