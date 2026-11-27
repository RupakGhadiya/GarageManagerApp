import { dayKey } from '@/lib/date'
import type { Attendance, AttendanceMark, Staff, StaffPayment } from './types'

const WEEKDAY_INDEX: Record<Staff['weeklyOff'], number> = { Sunday: 0, Monday: 1, Tuesday: 2, None: -1 }

/** All days of a month (YYYY-MM) as YYYY-MM-DD. */
export const daysOfMonth = (month: string): string[] => {
  const [y, m] = month.split('-').map(Number)
  const n = new Date(y!, m!, 0).getDate()
  return Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
}

export const isWeeklyOff = (s: Pick<Staff, 'weeklyOff'>, day: string): boolean =>
  new Date(day + 'T12:00:00').getDay() === WEEKDAY_INDEX[s.weeklyOff]

export interface MonthPay {
  /** Working days in the full month (weekly offs excluded). */
  workingDays: number
  /** Working days up to today. */
  workingDaysSoFar: number
  present: number
  half: number
  absent: number
  /** Worked on a weekly off. */
  offWorked: number
  /** present + half/2 + offWorked */
  paidDays: number
  earned: number
  advances: number
  salaryPaid: number
  bonus: number
  payable: number
}

export const monthPay = (
  s: Staff,
  attendance: Attendance,
  payments: StaffPayment[],
  month: string,
  today: string = dayKey(),
): MonthPay => {
  const days = daysOfMonth(month)
  let workingDays = 0
  let workingDaysSoFar = 0
  let present = 0
  let half = 0
  let absent = 0
  let offWorked = 0
  for (const d of days) {
    const off = isWeeklyOff(s, d)
    if (!off) {
      workingDays++
      if (d <= today) workingDaysSoFar++
    }
    const mark: AttendanceMark | undefined = attendance[d]?.[s.id]
    if (!mark) continue
    if (off && mark !== 'a') offWorked += mark === 'p' ? 1 : 0.5
    else if (mark === 'p') present++
    else if (mark === 'h') half++
    else absent++
  }
  const paidDays = present + half / 2 + offWorked
  let earned: number
  if (s.salaryType === 'daily') earned = s.salary * paidDays
  else {
    // Monthly: full salary, cut per day for absences / half days, plus extra for off days worked.
    const perDay = workingDays ? s.salary / workingDays : 0
    earned = s.salary - perDay * (absent + half / 2) + perDay * offWorked
  }
  earned = Math.round(earned)
  const mine = payments.filter((p) => p.staffId === s.id && p.month === month)
  const sum = (k: StaffPayment['kind']) => mine.filter((p) => p.kind === k).reduce((x, p) => x + p.amount, 0)
  const advances = sum('advance')
  const salaryPaid = sum('salary')
  const bonus = sum('bonus')
  return {
    workingDays,
    workingDaysSoFar,
    present,
    half,
    absent,
    offWorked,
    paidDays,
    earned,
    advances,
    salaryPaid,
    bonus,
    payable: Math.max(0, earned - advances - salaryPaid),
  }
}
