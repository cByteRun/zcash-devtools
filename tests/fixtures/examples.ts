const destination = 't1VmmGiyjVNeCjxDZzg7vZmd99WyzVby9yC'
export const link = 'zcash:' + destination + '?amount=0.02&amount=0.03'
export const sampleKey = 'viewing_key = DEMO_NOT_A_REAL_KEY'
export const examples = [
  ['Key in log', '[wallet] debug\n' + sampleKey],
  ['Invalid URI', link],
  [
    'Two findings',
    [
      '[wallet] build payment',
      sampleKey,
      'uri = ' + link,
      'DEBUG CommitTransaction: ' + 'a'.repeat(64),
      'INFO GetBlockRange client_ip=192.0.2.7 start_height=3000000 end_height=3000010',
      'INFO paid_at=2026-12-20T10:15:00Z payment_amount=0.02',
      '[wallet] request rejected',
    ].join('\n'),
  ],
]
