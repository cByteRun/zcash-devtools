import { z } from 'zod'
import { checkNetwork } from '../lib/networkReadiness.ts'
import { input, json } from '../lib/http.ts'
const query = z.strictObject({ network: z.enum(['test', 'main']), serverId: z.literal('zecrocks') })
const health = query.extend({ serverId: z.enum(['zecrocks', 'fastz']) })
const transaction = query.extend({
  txid: z.string().regex(/^[a-fA-F0-9]{64}$/),
  consent: z.literal(true),
})
export default {
  async fetch(req: Request) {
    try {
      const params = new URL(req.url).searchParams
      if (req.method === 'GET' && params.size === 2 && !req.body) {
        const data = health.parse(Object.fromEntries(params))
        return json(await checkNetwork(data.network, undefined, data.serverId))
      }
      if (req.method === 'POST' && !params.size) {
        const data = transaction.parse(await input(req))
        return json(await checkNetwork(data.network, data.txid))
      }
      return json({ error: 'unsupported' }, 405)
    } catch {
      return json({ error: 'invalid_request' }, 400)
    }
  },
}
