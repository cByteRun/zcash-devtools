import { useState, useEffect } from 'react'
import { LockKeyhole } from 'lucide-react'
import { report, availability } from '../api'
import { qr, paymentURI } from '../engine/zip321Builder'
import { type Network, type Flag, type Order } from '../../shared/contracts'
import { Banner } from './VerdictTrafficLight'
import c from '../App.module.css'

export function IncidentReportCard({ flags, close }: { flags: Flag[]; close: () => void }) {
  const [order, setOrder] = useState<Order>(),
    [busy, setBusy] = useState(false),
    [consent, setConsent] = useState(false),
    [image, setImage] = useState(''),
    [net, setNet] = useState<Network | null>()
  useEffect(() => {
    let current = true
    availability()
      .then((v) => {
        if (current) setNet(v.network === 'main' || v.network === 'test' ? v.network : null)
      })
      .catch(() => {
        if (current) setNet(null)
      })
    return () => {
      current = false
    }
  }, [])
  const price = net === 'main' ? '0,0005 ZEC' : '0,0005 TAZ'
  const chain = net === 'main' ? 'Mainnet' : 'Testnet'
  async function run(action: 'create' | 'check' | 'read' | 'close') {
    setBusy(true)
    try {
      if (!net) return
      const response = await report(action, flags, net)
      if (action === 'close' && response.state === 'EMPTY') {
        close()
        return
      }
      if (response.network && response.network !== net) throw Error('network')
      if (
        response.state === 'PENDING' &&
        response.address &&
        !response.reason &&
        response.network === net &&
        response.expires! > Date.now()
      )
        setImage(await qr(response.address, net))
      else setImage('')
      setOrder(response)
    } catch {
      setOrder({ state: 'REVIEW' })
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    if (!order || !['PENDING', 'PAID', 'GENERATING'].includes(order.state) || busy) return
    const timer = setTimeout(
      () => run(order.state === 'GENERATING' ? 'read' : 'check'),
      order.state === 'PENDING' ? 12000 : 5000,
    )
    return () => clearTimeout(timer)
  }, [order, busy])
  useEffect(() => {
    if (!image || !order?.expires) return
    const timer = setTimeout(() => setImage(''), Math.max(0, order.expires - Date.now()))
    return () => clearTimeout(timer)
  }, [order, image])
  const state = order?.state
  if (!net)
    return (
      <div className={c.stack}>
        <h2>Разбор от Overpay AI</h2>
        <p role="status">
          {net === null
            ? 'Приём платежей недоступен. Коды проверки не отправлены.'
            : 'Проверяем доступность сервиса…'}
        </p>
        <button className={c.secondary} onClick={close}>
          К локальному результату
        </button>
      </div>
    )
  const advice = order?.advice
  if (advice)
    return (
      <div className={c.stack}>
        <h2>Отчёт Overpay AI</h2>
        <p>Рекомендации модели требуют проверки. Локальное решение остаётся прежним.</p>
        {advice.map((a) => (
          <div key={a.code} className={c.advice}>
            <strong>
              {a.priority} · {a.impact}
            </strong>
            <p>{a.fix}</p>
            <p>{a.test}</p>
          </div>
        ))}
        {order && (
          <>
            <div className={c.row}>
              Оплата · {chain}
              <strong>{price}</strong>
            </div>
            <div className={c.row}>
              Расход Overpay<strong>{order?.cost ? '$' + order.cost : 'Нет квитанции'}</strong>
            </div>
          </>
        )}
        <button className={c.secondary} onClick={close}>
          К локальному результату
        </button>
        <details>
          <summary>Завершить заказ</summary>
          <p>
            Сохраните отчёт. После удаления доступа в этом браузере повторное открытие будет недоступно.
            Данные у поставщиков сохраняются.
          </p>
          <button className={c.link} disabled={busy} onClick={() => run('close')}>
            Удалить доступ и разрешить новый заказ
          </button>
        </details>
      </div>
    )
  return (
    <div className={c.stack}>
      <h2>Разбор от Overpay AI</h2>
      {!state || state === 'EMPTY' || state === 'UNAVAILABLE' ? (
        <>
          {flags.length > 0 && (
            <>
              <p>
                Получите порядок исправлений и способ проверить каждую правку. Модель получит только эти
                коды и приоритеты.
              </p>
              <div className={c.payload}>
                {flags.map((f) => (
                  <code key={f.code}>
                    {f.priority} · {f.code}
                  </code>
                ))}
              </div>
              <div className={c.local}>
                <LockKeyhole size={19} />
                Без лога, адреса, txid и ключей
              </div>
              <div className={c.row}>
                Счёт · {chain}
                <strong>{price}</strong>
              </div>
              {state !== 'UNAVAILABLE' && (
                <>
                  <label className={c.check}>
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                    />
                    Поставщик увидит платёж. Даже коды могут раскрыть тип ошибки. Разрешаю отправить
                    перечисленные коды и приоритеты. После подтверждения оплаты запрос уйдёт в Overpay.
                  </label>
                  <button
                    className={c.primary}
                    disabled={!consent || busy}
                    onClick={() => run('create')}
                  >
                    Показать счёт · {chain}
                  </button>
                </>
              )}
            </>
          )}
          {state === 'UNAVAILABLE' && (
            <p className={c.info}>Покупка отключена. Бесплатная проверка доступна.</p>
          )}
          {state === 'EMPTY' && (
            <p>
              Активная сессия не найдена. Если оплата уже прошла, не платите повторно. Проверьте историю
              кошелька и обратитесь к оператору сервиса.
            </p>
          )}
          {!flags.length && !state && (
            <p>
              Откройте отчёт по ранее созданному заказу в этом браузере. Новый платёж не потребуется.
            </p>
          )}
          {state !== 'UNAVAILABLE' && (
            <button disabled={busy} className={c.link} onClick={() => run('read')}>
              Проверить существующий заказ
            </button>
          )}
        </>
      ) : (
        <>
          {state === 'EXPIRED' && (
            <button className={c.secondary} disabled={busy} onClick={() => run('close')}>
              Закрыть неоплаченный счёт
            </button>
          )}
          {order?.flags && (
            <div className={c.payload}>Заказ · {order.flags.map((f) => f.code).join(', ')}</div>
          )}
          {state === 'PENDING' &&
            order?.address &&
            image &&
            !order.reason &&
            order.expires! > Date.now() && (
              <>
                <p>
                  Только {chain} · {price}. Срок до {new Date(order.expires!).toLocaleTimeString('ru')}.
                  {net === 'main'
                    ? 'Это реальный платёж ZEC. Проверьте адрес и сумму в кошельке.'
                    : 'Не отправляйте реальные ZEC.'}
                </p>
                <img className={c.qr} src={image} alt="QR счёта ZIP-321" />
                <code className={c.payload}>{paymentURI(order.address, net)}</code>
              </>
            )}
          <Banner
            status={state === 'REVIEW' || state === 'RETRYABLE' ? 'WARN' : 'UNKNOWN'}
            title={
              {
                COMPLETE: 'Отчёт готов',
                PENDING: order?.reason === 'underpaid' ? 'Неполная оплата' : 'Ждём подтверждения',
                PAID: 'Оплата подтверждена',
                EXPIRED: 'Срок счёта истёк',
                GENERATING: 'Готовим объяснение',
                RETRYABLE: 'Ответ задерживается',
                REVIEW: 'Нужна сверка',
              }[state]
            }
          >
            {state === 'REVIEW'
              ? 'Проверьте прежний заказ и сохраните данные платежа для оператора. '
              : ''}
            Если перевод уже сделан, не платите повторно. Сохраните сессию этого браузера.
          </Banner>
          <button
            className={c.primary}
            disabled={busy}
            onClick={() =>
              run(state === 'REVIEW' || state === 'GENERATING' || state === 'EXPIRED' ? 'read' : 'check')
            }
          >
            {busy ? 'Запрашиваем…' : 'Проверить тот же заказ'}
          </button>
        </>
      )}
    </div>
  )
}
