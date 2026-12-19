import { z } from 'zod'
import { priority, rules, type Code } from '../shared/contracts.ts'
import { scanSecrets } from '../src/engine/privacyScanner.ts'
const code = z.enum(Object.keys(rules) as [Code, ...Code[]])
const flag = z.strictObject({ code, priority: z.enum(['P0', 'P1', 'P2']) })
export const flagsSchema = z
  .array(flag)
  .min(1)
  .max(12)
  .refine(
    (list) =>
      new Set(list.map((f) => f.code)).size === list.length &&
      list.every((f) => priority(f.code) === f.priority && !scanSecrets(f.code).masked),
  )
export const operation = z.discriminatedUnion('action', [
  z.strictObject({
    action: z.literal('create'),
    version: z.literal('v1'),
    network: z.enum(['main', 'test']),
    consent: z.literal(true),
    flags: flagsSchema,
  }),
  z.strictObject({ action: z.literal('check') }),
  z.strictObject({ action: z.literal('read') }),
  z.strictObject({ action: z.literal('close') }),
])
export const adviceSchema = z
  .array(
    flag.extend({
      impact: z.string().trim().min(1).max(500),
      fix: z.string().trim().min(1).max(500),
      test: z.string().trim().min(1).max(500),
    }),
  )
  .min(1)
  .max(12)
