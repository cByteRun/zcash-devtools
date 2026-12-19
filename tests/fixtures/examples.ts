const destination = 't1VmmGiyjVNeCjxDZzg7vZmd99WyzVby9yC'
export const link = 'zcash:' + destination + '?amount=0.02&amount=0.03'
export const sampleKey = 'viewing_key = DEMO_NOT_A_REAL_KEY'
export const examples = [
  ['Ключ в логе', '[wallet] debug\n' + sampleKey],
  ['Ошибка ссылки', link],
  [
    'Две проблемы',
    '[wallet] build payment\n' + sampleKey + '\nuri = ' + link + '\n[wallet] request rejected',
  ],
]
