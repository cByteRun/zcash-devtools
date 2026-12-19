import { connect } from 'node:http2'
// Unary gRPC over TLS. The four read-only wire contracts are in lib/proto/.
export function uint(n: bigint) {
  const out: number[] = []
  while (n >= 128n) {
    out.push(Number(n & 127n) | 128)
    n >>= 7n
  }
  return Buffer.from([...out, Number(n)])
}
export function fields(buf: Buffer) {
  let p = 0
  function read() {
    let n = 0n
    for (let i = 0n; i <= 63n && p < buf.length; i += 7n) {
      const byte = buf[p++]
      n |= BigInt(byte & 127) << i
      if (byte < 128) {
        if (n > 0xffffffffffffffffn) break
        return n
      }
    }
    throw Error('wire')
  }
  const bytes = new Map<number, Buffer>(),
    nums = new Map<number, bigint>()
  while (p < buf.length) {
    const key = Number(read()),
      field = key >>> 3,
      type = key & 7
    if (!field) throw Error('field')
    if (type === 0) nums.set(field, read())
    else if (type === 2) {
      const n = Number(read())
      if (p + n > buf.length) throw Error('length')
      bytes.set(field, buf.subarray(p, p + n))
      p += n
    } else if (type === 1 || type === 5) p += type === 1 ? 8 : 4
    else throw Error('wire')
  }
  if (p !== buf.length) throw Error('length')
  return { bytes, nums }
}
export type Method = 'GetLightdInfo' | 'GetLatestBlock' | 'GetBlock' | 'GetTransaction'
export function rpc(host: string, method: Method, body = Buffer.alloc(0) as Buffer) {
  return new Promise<ReturnType<typeof fields>>((resolve, reject) => {
    const session = connect('https://' + host + ':443')
    const timer = setTimeout(() => fail('timeout'), 3000)
    function close() {
      clearTimeout(timer)
      session.destroy()
    }
    function fail(reason = 'rpc') {
      reject(Error(reason))
      close()
    }
    session.on('error', () => fail())
    const request = session.request({
      ':method': 'POST',
      ':path': '/cash.z.wallet.sdk.rpc.CompactTxStreamer/' + method,
      'content-type': 'application/grpc',
      te: 'trailers',
      'grpc-timeout': '3S',
    })
    const chunks: Buffer[] = []
    let size = 0,
      status = '',
      http = 0
    request.on('response', (h) => {
      http = Number(h[':status'])
      status = String(h['grpc-status'] ?? '')
    })
    request.on('trailers', (h) => {
      status = String(h['grpc-status'])
    })
    request.on('data', (b: Buffer) => {
      if ((size += b.length) > 4194304) return fail()
      chunks.push(b)
    })
    request.on('error', () => fail())
    request.on('end', () => {
      const frame = Buffer.concat(chunks)
      if (
        http !== 200 ||
        status !== '0' ||
        frame.length < 5 ||
        frame[0] !== 0 ||
        frame.readUInt32BE(1) !== frame.length - 5
      )
        return fail(status === '4' ? 'timeout' : 'rpc')
      try {
        resolve(fields(frame.subarray(5)))
      } catch {
        reject(Error('wire'))
      } finally {
        close()
      }
    })
    const head = Buffer.alloc(5)
    head.writeUInt32BE(body.length, 1)
    request.end(Buffer.concat([head, body]))
  })
}
