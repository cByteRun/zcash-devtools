export type Network = 'main' | 'test'
export type Status = 'PASS' | 'WARN' | 'BLOCK' | 'UNKNOWN'
export const rules = {
  SECRET_PATTERN: [
    'BLOCK',
    'Возможная утечка ключа',
    'Скройте секрет в копии. Не публикуйте оригинал. Если ключ уже раскрыт, обратитесь к владельцу кошелька.',
  ],
  ADDRESS_COEXPOSURE: [
    'WARN',
    'Адреса видны вместе',
    'Прозрачный и единый адрес есть в одной записи. Уберите их перед публикацией. Это не доказывает общего владельца.',
  ],
  LOG_METADATA: [
    'WARN',
    'В логе есть метаданные',
    'Уберите из публикуемой копии адреса, идентификаторы и содержимое memo.',
  ],
  INVALID_URI: [
    'BLOCK',
    'Ошибка платёжной ссылки',
    'Проверьте параметры ZIP-321 в генераторе. Не меняйте сумму без подтверждения отправителя.',
  ],
  INVALID_MEMO: [
    'BLOCK',
    'Неверное поле memo',
    'Проверьте поддержку memo получателем и кодировку base64url без дополнения. Предел — 512 байт.',
  ],
  WRONG_NETWORK: ['BLOCK', 'Другая сеть', 'Уточните сеть получателя и проверьте настройки интеграции.'],
  INVALID_BECH32M: [
    'BLOCK',
    'Повреждён адрес TEX',
    'Запросите исходный адрес ещё раз. Проверьте длину и контрольную сумму.',
  ],
  INVALID_ADDRESS: [
    'BLOCK',
    'Адрес не прошёл проверку',
    'Запросите адрес повторно. Не исправляйте его вручную.',
  ],
  TRANSPARENT_INPUTS_REQUIRED: [
    'WARN',
    'Для TEX нужны прозрачные входы',
    'Уточните поддержку TEX в кошельке. По адресу нельзя определить источник средств.',
  ],
  NU8_SAPLING_DEPRECATED: [
    'WARN',
    'Ограничение Sapling после NU8',
    'Чистый приток средств в Sapling запрещён. Попросите поддерживаемый адрес. Состав транзакции неизвестен.',
  ],
  UNSUPPORTED_SCOPE: [
    'UNKNOWN',
    'Недостаточно данных',
    'Проверьте формат. Поддерживаются лог, один получатель ZEC, адрес или ссылка zcash:.',
  ],
  WORKER_ERROR: ['UNKNOWN', 'Проверка прервана', 'Попробуйте меньший фрагмент. Данные не отправлялись.'],
  RPC_ERROR: ['UNKNOWN', 'Сервер недоступен', 'Проверьте соединение и повторите запрос.'],
  RPC_TIMEOUT: ['UNKNOWN', 'Сервер не ответил вовремя', 'Попробуйте повторить сверку сети.'],
  INSUFFICIENT_DATA: [
    'UNKNOWN',
    'Не хватает данных для сверки',
    'Нужны два согласованных независимых источника и актуальный профиль сети.',
  ],
  BRANCH_MISMATCH: ['BLOCK', 'Ветвь протокола не совпадает', 'Сверьте высоту активации и версию узла.'],
  HASH_MISMATCH: ['BLOCK', 'Разные хеши на общей высоте', 'Уточните состояние сервера до подключения.'],
  LAGGING: ['WARN', 'Сервер отстаёт', 'Повторите проверку после синхронизации.'],
} as const
export type Code = keyof typeof rules
export type Finding = { code: Code; line?: number; detail?: string }
export type Audit = { issues: Finding[]; copy: string; kind: string; masked: number; elapsed: number }
export const priority = (code: Code) =>
  (({ BLOCK: 'P0', WARN: 'P1', UNKNOWN: 'P2' }) as const)[rules[code][0]]
export type Flag = { code: Code; priority: 'P0' | 'P1' | 'P2' }
export type NetResult = {
  code?: Code
  source: string
  latency: number
  height?: number
  lag?: number
  branch?: string
  tx?: 'MEMPOOL' | 'MINED' | 'OFF_CHAIN' | 'UNKNOWN'
  fallbackHeight?: number
}
export type Advice = Flag & { impact: string; fix: string; test: string }
export type Order = {
  network?: Network
  state:
    | 'UNAVAILABLE'
    | 'PENDING'
    | 'EXPIRED'
    | 'PAID'
    | 'GENERATING'
    | 'RETRYABLE'
    | 'REVIEW'
    | 'COMPLETE'
    | 'EMPTY'
  address?: string
  expires?: number
  advice?: Advice[]
  cost?: string
  reason?: string
  flags?: Flag[]
}
export const PRICE = 50000
