const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
const inr2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** ₹1,43,300 */
export const money = (n: number): string => (n < 0 ? '−' : '') + '₹' + inr.format(Math.round(Math.abs(n)))
/** 1,43,300.00 (bill line style) */
export const money2 = (n: number): string => inr2.format(n)
/** 48,230 */
export const num = (n: number): string => inr.format(n)
/** Compact for charts: ₹3.8L / ₹42k */
export const moneyShort = (n: number): string => {
  const a = Math.abs(n)
  if (a >= 100000) return '₹' + (n / 100000).toFixed(1).replace(/\.0$/, '') + 'L'
  if (a >= 1000) return '₹' + Math.round(n / 1000) + 'k'
  return money(n)
}

/** Parse "₹1,200", "1200.50", "  2,000 " → number. Empty → 0. */
export const parseAmount = (s: string | number): number => {
  if (typeof s === 'number') return s
  const n = parseFloat(s.replace(/[₹,\s]/g, ''))
  return Number.isFinite(n) ? n : 0
}

export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')

/** "+91 98220 45127" */
export const phone = (m: string): string => {
  const d = m.replace(/\D/g, '').slice(-10)
  return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : m
}

/** "MH12KT4521" → "MH 12 KT 4521" */
export const plate = (s: string): string => {
  const c = s.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const m = c.match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/)
  return m ? [m[1], m[2], m[3], m[4]].filter(Boolean).join(' ') : s.toUpperCase().trim()
}

export const pct = (part: number, whole: number): number => (whole > 0 ? Math.round((part / whole) * 100) : 0)
