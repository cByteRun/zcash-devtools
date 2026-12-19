import { analyzeIncident } from './incident.ts'
import { rules, type Network, type Finding, type Audit, type Status } from '../../shared/contracts.ts'
import { checkAddress, checkURI } from './compatEngine.ts'
import { scanSecrets, metadata } from './privacyScanner.ts'
export const MAX = 262144
export const states: Status[] = ['BLOCK', 'UNKNOWN', 'WARN', 'PASS']
export const order = (a: Finding, b: Finding) =>
  states.indexOf(rules[a.code][0]) - states.indexOf(rules[b.code][0])
export const verdict = (issues: Finding[]): Status =>
  issues.length ? rules[[...issues].sort(order)[0].code][0] : 'PASS'
export function audit(text: string, net: Network): Audit {
  const start = performance.now(),
    raw = text.trim()
  if (!raw || new TextEncoder().encode(text).length > MAX) throw Error('input')
  const { copy, masked, first, evidence } = scanSecrets(text)
  const issues: Finding[] = []
  if (masked) issues.push({ code: 'SECRET_PATTERN', line: text.slice(0, first).split('\n').length })
  let kind = 'Log'
  if (/^zcash:/i.test(raw) && !raw.includes('\n')) {
    kind = 'ZIP-321'
    issues.push(...checkURI(raw, net))
  } else if (/^(?:t[13m2]|u(?:test)?1|zs1|ztestsapling1|tex(?:test)?1)[a-z0-9]+$/i.test(raw)) {
    kind = 'Address'
    issues.push(...checkAddress(raw, net))
  } else {
    const log = /^\s*(?:\[|\{|\d{2}[:\d]|(?:DEBUG|INFO|WARN|ERROR)\b)|\b[\w-]{1,80}["']?\s*[:=]/im.test(
      raw,
    )
    if (!log && !masked) issues.push({ code: 'UNSUPPORTED_SCOPE' })
    const lines = text.split('\n')
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      for (const match of line.matchAll(/zcash:[^\s"'<>}\]]+/gi)) {
        for (const finding of checkURI(match[0], net)) issues.push({ ...finding, line: i + 1 })
      }
      issues.push(...metadata(line, i + 1))
    }
  }
  const incident = analyzeIncident(text, masked, evidence, issues)
  const seen = new Set<string>()
  return {
    incident,
    copy,
    masked,
    kind,
    issues: issues
      .filter(({ code, line, detail }) => {
        const key = code === 'LOG_METADATA' || code === 'ADDRESS_COEXPOSURE'
          ? JSON.stringify([code, detail])
          : JSON.stringify([code, line, detail])
        return !seen.has(key) && seen.add(key)
      })
      .sort(order),
    elapsed: Math.ceil(performance.now() - start),
  }
}
