import { dayKey, monthKey } from '@/lib/date'
import type { LedgerEntry } from './types'

/**
 * Monthly repeating entries: for each entry marked "repeat monthly", create this
 * month's copy once its day of month has come, if it isn't there yet.
 */
export const dueRecurringEntries = (entries: LedgerEntry[], now: Date = new Date()): Omit<LedgerEntry, 'id'>[] => {
  const month = monthKey(now)
  const today = dayKey(now)
  const out: Omit<LedgerEntry, 'id'>[] = []
  for (const e of entries.filter((x) => x.repeatMonthly)) {
    if (monthKey(e.date) >= month) continue
    const exists = entries.some((x) => monthKey(x.date) === month && x.category === e.category && x.amount === e.amount && x.note === e.note && x.kind === e.kind)
    if (exists) continue
    const src = new Date(e.date)
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    const d = new Date(now.getFullYear(), now.getMonth(), Math.min(src.getDate(), lastDay), src.getHours(), src.getMinutes())
    if (dayKey(d) > today) continue
    out.push({ ...e, date: d.toISOString(), repeatMonthly: false })
  }
  return out
}
