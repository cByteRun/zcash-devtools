import { it, expect } from 'vitest'
import { mkdtempSync, openSync, readFileSync, writeFileSync, closeSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { inspectPayment } from '../src/engine/sdk'
import { localQr } from '../src/engine/zip321Builder'
import golden from './fixtures/golden.json'
import checkpoint from './fixtures/ft01-checkpoint.json'
import { audit } from '../src/engine/decide'
import zip321 from './fixtures/zip321-vectors.json' with { type: 'json' }
import type { Network } from '../shared/contracts'
for (const item of golden)
  it(item.id + ' · fixed expectation, SDK and CLI', () => {
    const result = inspectPayment(item.text, item.network as Network)
    expect(result.status).toBe(item.status)
    expect(result.findings.map((f) => f.code)).toEqual(item.codes)
    const dir = mkdtempSync(join(tmpdir(), 'zcash-golden-'))
    const files = ['input', 'out', 'err'].map((x) => join(dir, x))
    writeFileSync(files[0], item.text)
    const stdio = files.map((file, i) => openSync(file, i ? 'w' : 'r'))
    try {
      const run = spawnSync(
        process.execPath,
        ['scripts/privacy-ci.mjs', '--strict', ...(item.network === 'test' ? ['--testnet'] : [])],
        { stdio, timeout: 5000 },
      )
      expect(run.error).toBeUndefined()
      const stdout = readFileSync(files[1], 'utf8')
      expect(readFileSync(files[2], 'utf8')).toBe('')
      expect(run.status).toBe(item.status === 'PASS' ? 0 : item.status === 'UNKNOWN' ? 2 : 1)
      expect(JSON.parse(stdout)).toEqual(result)
      expect(stdout).not.toContain('PRIVATE_MARKER')
    } finally {
      stdio.forEach((fd) => closeSync(fd))
      rmSync(dir, { recursive: true })
    }
  })
it('QR accepts only a checked URI with no issues', async () => {
  expect(await localQr(golden[3].text, 'main')).toMatch(/^data:image\/png/)
  for (const row of golden.filter((g) => g.status !== 'PASS'))
    await expect(localQr(row.text, row.network as Network)).rejects.toThrow()
})
import { compareWallets } from '../src/engine/sdk'
it('Profiles compare explicit capabilities and preserve unknowns', () => {
  const r = compareWallets(
    'zcash:' + golden[14].text,
    'main',
    { ZIP321: true, TEX: false },
    { TEX: true },
  )
  expect(r.requirements).toEqual([
    { feature: 'ZIP321', left: true, right: null },
    { feature: 'TEX', left: false, right: true },
  ])
  expect(r.result.status).toBe('WARN')
})

it('C08 · repeated URI defects retain both lines after scanning', () => {
  const valid = 'zcash:' + zip321.test + '?amount=1'
  const invalid = valid + '&amount=2'
  const first = inspectPayment('INFO uri=' + invalid + '\nINFO uri=' + invalid, 'test')
  expect(first.findings.filter(({ code }) => code === 'INVALID_URI').map(({ line }) => line))
    .toEqual([1, 2])
  const corrected = inspectPayment('INFO uri=' + valid + '\nINFO uri=' + invalid, 'test')
  expect(corrected.status).toBe('BLOCK')
  expect(corrected.findings.find(({ code }) => code === 'INVALID_URI')?.line).toBe(2)
})

it('C08 · transparent memo blocks an indexed request', () => {
  const uri = 'zcash:' + zip321.test + '?amount=1&address.1=' + zip321.test + '&memo.1=SGk'
  expect(inspectPayment(uri, 'test').findings).toEqual([{ code: 'INVALID_MEMO', priority: 'P0' }])
})

for (const [index, item] of checkpoint.entries()) {
  it('FT01 checkpoint · pre-labelled case ' + (index + 1), () => {
    const { issues, copy } = audit(item.text, item.net as Network)
    expect(issues.map(({ code }) => code)).toEqual(item.expected)
    if (item.expected.includes('SECRET_PATTERN')) {
      expect(copy).not.toMatch(/fixture_?only/i)
      expect(audit(copy, item.net as Network).issues.map(({ code }) => code))
        .not.toContain('SECRET_PATTERN')
    }
  })
}
