import type { ISODate } from '@/domain/types'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const nowISO = (): ISODate => new Date().toISOString()

/** Local YYYY-MM-DD for a date. */
export const dayKey = (d: Date | string = new Date()): string => {
  const x = typeof d === 'string' ? new Date(d) : d
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}
/** Local YYYY-MM */
export const monthKey = (d: Date | string = new Date()): string => dayKey(d).slice(0, 7)

export const addDays = (d: Date, n: number): Date => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
export const daysAgo = (n: number, hour = 10, min = 0): ISODate => {
  const d = addDays(new Date(), -n)
  d.setHours(hour, min, 0, 0)
  return d.toISOString()
}
export const daysFromNow = (n: number, hour = 10): ISODate => daysAgo(-n, hour)

export const startOfDay = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate())
export const diffDays = (a: Date | string, b: Date | string = new Date()): number =>
  Math.round((startOfDay(new Date(a)).getTime() - startOfDay(new Date(b)).getTime()) / 86400000)

export const isSameDay = (a: string | Date, b: string | Date): boolean => dayKey(a) === dayKey(b)

/** 26 Nov 2026 */
export const fmtDate = (s?: string): string => {
  if (!s) return '—'
  const d = new Date(s)
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}
/** 26 Nov */
export const fmtDayMonth = (s: string): string => {
  const d = new Date(s)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}
/** 4:30 pm */
export const fmtTime = (s: string): string => {
  const d = new Date(s)
  let h = d.getHours()
  const ap = h >= 12 ? 'pm' : 'am'
  h = h % 12 || 12
  return `${h}:${String(d.getMinutes()).padStart(2, '0')} ${ap}`
}
/** 27 Nov, 6 pm */
export const fmtDayTime = (s: string): string => {
  const d = new Date(s)
  const m = d.getMinutes()
  let h = d.getHours()
  const ap = h >= 12 ? 'pm' : 'am'
  h = h % 12 || 12
  return `${fmtDayMonth(s)}, ${h}${m ? ':' + String(m).padStart(2, '0') : ''} ${ap}`
}
/** Thu, 26 Nov 2026 */
export const fmtLongDay = (d: Date = new Date()): string => `${WD[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
export const weekday = (d: Date): string => WD[d.getDay()]!
export const monthName = (key: string): string => {
  const [y, m] = key.split('-').map(Number)
  return `${MONTHS_LONG[m! - 1]} ${y}`
}
export const monthShort = (key: string): string => MONTHS[Number(key.split('-')[1]) - 1]!

/** "today", "yesterday", "8 Nov" */
export const relDay = (s: string): string => {
  const d = diffDays(s)
  if (d === 0) return 'today'
  if (d === -1) return 'yesterday'
  return fmtDayMonth(s)
}

/** Indian financial year label for a date: "26-27" */
export const fyLabel = (d: Date = new Date()): string => {
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1
  return `${String(y).slice(2)}-${String(y + 1).slice(2)}`
}
export const fyStart = (d: Date = new Date()): Date => new Date(d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1, 3, 1)

/** For <input type="date"> */
export const toDateInput = (s?: string): string => (s ? dayKey(s) : '')
export const fromDateInput = (v: string): ISODate | undefined => (v ? new Date(v + 'T12:00:00').toISOString() : undefined)
/** For <input type="datetime-local"> */
export const toDateTimeInput = (s?: string): string => {
  if (!s) return ''
  const d = new Date(s)
  return `${dayKey(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
export const fromDateTimeInput = (v: string): ISODate | undefined => (v ? new Date(v).toISOString() : undefined)

export const lastNMonths = (n: number, from: Date = new Date()): string[] => {
  const out: string[] = []
  for (let i = n - 1; i >= 0; i--) out.push(monthKey(new Date(from.getFullYear(), from.getMonth() - i, 1)))
  return out
}
