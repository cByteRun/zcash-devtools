export type Network = 'main' | 'test'
export type Status = 'PASS' | 'WARN' | 'BLOCK' | 'UNKNOWN'
export const rules = {
  SECRET_PATTERN: [
    'BLOCK',
    'Possible secret exposure',
    'Redact the secret in a copy and keep the original private. If it was already exposed, contact the owner of the affected wallet or application.',
  ],
  ADDRESS_COEXPOSURE: [
    'WARN',
    'Addresses exposed together',
    'A transparent address and a Unified Address appear in one record. Remove both before sharing. They may belong to different people.',
  ],
  LOG_METADATA: [
    'WARN',
    'Log contains metadata',
    'Remove addresses, identifiers, and memo contents from the copy before sharing.',
  ],
  INVALID_URI: [
    'BLOCK',
    'Invalid payment URI',
    'Check the ZIP-321 parameters in your generator. Confirm any amount change with the sender.',
  ],
  INVALID_MEMO: [
    'BLOCK',
    'Invalid memo',
    'Check recipient memo support and unpadded base64url encoding. The limit is 512 bytes.',
  ],
  WRONG_NETWORK: ['BLOCK', 'Network mismatch', 'Confirm the recipient’s network and check your integration settings.'],
  INVALID_BECH32M: [
    'BLOCK',
    'Invalid TEX address',
    'Request the original address again. Check its length and checksum.',
  ],
  INVALID_ADDRESS: [
    'BLOCK',
    'Invalid address',
    'Request a fresh copy of the address.',
  ],
  TRANSPARENT_INPUTS_REQUIRED: [
    'WARN',
    'TEX requires transparent inputs',
    'Check TEX support in the sending wallet. The wallet determines the available funding inputs.',
  ],
  NU8_SAPLING_DEPRECATED: [
    'WARN',
    'Sapling restriction after NU8',
    'NU8 prohibits net inflows into Sapling. Ask for a supported address. Transaction composition is unknown.',
  ],
  UNSUPPORTED_SCOPE: [
    'UNKNOWN',
    'Insufficient data',
    'Use a log, an address, or a zcash: URI for a single ZEC recipient.',
  ],
  WORKER_ERROR: ['UNKNOWN', 'Check interrupted', 'Try a smaller excerpt. Your input stayed in this tab.'],
  RPC_ERROR: ['UNKNOWN', 'Server unavailable', 'Check your connection and try again.'],
  RPC_TIMEOUT: ['UNKNOWN', 'Server timed out', 'Try verifying the network again.'],
  INSUFFICIENT_DATA: [
    'UNKNOWN',
    'Insufficient verification data',
    'Verification requires two agreeing independent sources and a current network profile.',
  ],
  BRANCH_MISMATCH: ['BLOCK', 'Protocol branch mismatch', 'Check the activation height and node version.'],
  HASH_MISMATCH: ['BLOCK', 'Block hash mismatch at the same height', 'Investigate the server before connecting.'],
  LAGGING: ['WARN', 'Server is behind', 'Check again after the server synchronizes.'],
} as const
export type Code = keyof typeof rules
export type Finding = { code: Code; line?: number; detail?: string }
export type Audit = { incident?: ReturnType<typeof import('../src/engine/incident.ts').analyzeIncident>; issues: Finding[]; copy: string; kind: string; masked: number; elapsed: number }
export const priority = (code: Code) =>
  (({ BLOCK: 'P0', WARN: 'P1', UNKNOWN: 'P2' }) as const)[rules[code][0]]
export type Flag = { code: Code; priority: 'P0' | 'P1' | 'P2' }
export const networkEvidence = {
  REFERENCES_NOT_CONFIGURED: 'Two distinct reference servers must be configured.',
  REFERENCE_CHECK_FAILED: 'A required node or common-height block could not be read.',
  OBSERVATIONS_INCONCLUSIVE: 'Heights, branches or common-height hashes could not establish agreement.',
  TARGET_OBSERVATION_INCOMPLETE: 'The server did not return consistent network and height data.',
} as const
export type NetResult = {
  evidence?: keyof typeof networkEvidence
  fallbackSource?: string
  code?: Code
  source: string
  latency: number
  rpcMs?: number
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
