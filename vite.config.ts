import { defineConfig, loadEnv, type ViteDevServer } from 'vite'
import { resolve } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
export default defineConfig(({ mode, isPreview }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const [name, val] of Object.entries(env)) process.env[name] ??= val
  process.env.APP_ORIGIN ??= isPreview ? 'http://localhost:4173' : 'http://localhost:5173'
  function register(server: Pick<ViteDevServer, 'middlewares'>) {
    server.middlewares.use('/api', async (req: IncomingMessage, res: ServerResponse) => {
      try {
        const url = new URL(req.url!, 'http://localhost')
        const handler =
          url.pathname === '/network'
            ? await import('./api/network.ts')
            : url.pathname === '/ai-report'
              ? await import('./api/ai-report.ts')
              : null
        if (!handler) {
          res.writeHead(404).end()
          return
        }
        const chunks: Buffer[] = []
        let size = 0
        for await (const chunk of req) {
          if ((size += chunk.length) > 4096) {
            res.writeHead(413).end()
            return
          }
          chunks.push(chunk)
        }
        const response = await handler.default.fetch(
          new Request(url, {
            method: req.method,
            headers: req.headers as Record<string, string>,
            body: size ? Buffer.concat(chunks) : undefined,
          }),
        )
        res.writeHead(response.status, Object.fromEntries(response.headers))
        res.end(await response.text())
      } catch {
        res.writeHead(500).end()
      }
    })
  }
  return {
    root: resolve('.'),
    server: { strictPort: true },
    plugins: [{ name: 'devguard-api', configureServer: register, configurePreviewServer: register }],
    worker: { format: 'iife' },
  }
})
