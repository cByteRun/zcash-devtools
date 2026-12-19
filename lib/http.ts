export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, {
    status,
    headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers },
  })
export async function input(req: Request) {
  const origin = process.env.APP_ORIGIN
  if (
    !origin ||
    req.headers.get('origin') !== origin ||
    req.headers.get('content-type')?.split(';')[0] !== 'application/json'
  )
    throw Error('origin')
  if (Number(req.headers.get('content-length')) > 4096) throw Error('size')
  const reader = req.body?.getReader()
  if (!reader) throw Error('body')
  const chunks = []
  let size = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    if ((size += value.length) > 4096) {
      await reader.cancel()
      throw Error('size')
    }
    chunks.push(value)
  }
  return JSON.parse(Buffer.concat(chunks).toString()) as unknown
}
