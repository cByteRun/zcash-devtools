// Decimal USD arithmetic using units of 10^-12 USD. TAZ has no monetary value.
function units(x: string) {
  if (!/^\d+(\.\d{1,12})?$/.test(x)) throw Error('USD')
  const [whole, fraction = ''] = x.split('.')
  return BigInt(whole + fraction.padEnd(12, '0'))
}
function usd(n: bigint) {
  const v = (n < 0n ? -n : n).toString().padStart(13, '0')
  return (n < 0n ? '-' : '') + v.slice(0, -12) + '.' + v.slice(-12).replace(/0+$/, '').padEnd(2, '0')
}
export function economics(
  charges: (string | undefined)[],
  sale?: { zecUnits: bigint; rateUsd: string },
) {
  if (!charges.length || !charges.every((x): x is string => x !== undefined)) return {}
  const cost = charges.reduce((n, x) => n + units(x), 0n)
  if (!sale) return { cost: usd(cost) }
  const revenue = (sale.zecUnits * units(sale.rateUsd)) / 100000000n
  return {
    cost: usd(cost),
    revenue: usd(revenue),
    balance: usd(revenue - cost),
    percent: revenue > 0n ? Number((10000n * (revenue - cost)) / revenue) / 100 : undefined,
  }
}
