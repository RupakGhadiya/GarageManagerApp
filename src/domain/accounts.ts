/**
 * Balances for customers and suppliers, plus a unified money ledger
 * (cash-basis) that powers the day book, P&L and reports.
 */
import { dayKey, diffDays, fmtTime } from '@/lib/date'
import { billBreakup, jobTotal } from './billing'
import type { AppData, Customer, CustomerPayment, Job, MoneyChannel, Purchase, Supplier, SupplierPayment } from './types'

/* ------------------------------ Customers ------------------------------ */

export interface CustomerBalance {
  /** Sum of all invoiced job bills. */
  billed: number
  /** Everything the customer has paid, advances included. */
  paid: number
  /** Unpaid amount on invoiced bills. */
  balance: number
  /** Advances taken on jobs that are not billed yet. */
  advanceHeld: number
  oldestDueDays: number
}

export const customerBalance = (customerId: string, jobs: Job[], payments: CustomerPayment[]): CustomerBalance => {
  const invoiced = jobs.filter((j) => j.customerId === customerId && j.invoice)
  const invoicedIds = new Set(invoiced.map((j) => j.id))
  const mine = payments.filter((p) => p.customerId === customerId)
  const billed = invoiced.reduce((s, j) => s + jobTotal(j), 0)
  const paidOnBills = mine.filter((p) => !p.jobId || invoicedIds.has(p.jobId)).reduce((s, p) => s + p.amount, 0)
  const advanceHeld = mine.filter((p) => p.jobId && !invoicedIds.has(p.jobId)).reduce((s, p) => s + p.amount, 0)

  // Each bill is settled by its own payments; payments not tied to a bill go to the oldest first.
  let loose = mine.filter((p) => !p.jobId).reduce((s, p) => s + p.amount, 0)
  let oldestDueDays = 0
  for (const j of [...invoiced].sort((a, b) => a.invoice!.date.localeCompare(b.invoice!.date))) {
    let pending = jobTotal(j) - mine.filter((p) => p.jobId === j.id).reduce((s, p) => s + p.amount, 0)
    const use = Math.min(Math.max(0, pending), loose)
    pending -= use
    loose -= use
    if (pending > 0 && !oldestDueDays) oldestDueDays = Math.max(0, -diffDays(j.invoice!.date))
  }
  return { billed, paid: paidOnBills + advanceHeld, balance: Math.max(0, billed - paidOnBills), advanceHeld, oldestDueDays }
}

/** Customers who owe money, biggest first. */
export const customersWithDue = (data: Pick<AppData, 'customers' | 'jobs' | 'payments'>) =>
  data.customers
    .map((c) => ({ customer: c, ...customerBalance(c.id, data.jobs, data.payments) }))
    .filter((x) => x.balance > 0)
    .sort((a, b) => b.balance - a.balance)

export const lastVisit = (customerId: string, jobs: Job[]): string | undefined =>
  jobs
    .filter((j) => j.customerId === customerId)
    .map((j) => j.createdAt)
    .sort()
    .pop()

/** No visit in 6 months and nothing open now. */
export const isOldCustomer = (c: Customer, jobs: Job[]): boolean => {
  const lv = lastVisit(c.id, jobs)
  if (!lv) return false
  const open = jobs.some((j) => j.customerId === c.id && j.stage !== 'delivered')
  return !open && -diffDays(lv) >= 180
}

/** The invoiced job a new payment should go against (oldest unpaid), if any. */
export const oldestUnpaidJob = (customerId: string, jobs: Job[], payments: CustomerPayment[]): Job | undefined =>
  jobs
    .filter((j) => j.customerId === customerId && j.invoice)
    .sort((a, b) => a.invoice!.date.localeCompare(b.invoice!.date))
    .find((j) => jobTotal(j) - payments.filter((p) => p.jobId === j.id).reduce((s, p) => s + p.amount, 0) > 0)

/* ------------------------------ Suppliers ------------------------------ */

export const purchasePaid = (purchaseId: string, payments: SupplierPayment[]): number =>
  payments.reduce((s, p) => s + p.allocations.filter((a) => a.purchaseId === purchaseId).reduce((x, a) => x + a.amount, 0), 0)

export const purchasePending = (p: Purchase, payments: SupplierPayment[]): number => Math.max(0, p.total - purchasePaid(p.id, payments))

export interface SupplierBalance {
  owed: number
  nextDue?: string
  boughtThisYear: number
  paidThisYear: number
}

export const supplierBalance = (s: Supplier, purchases: Purchase[], payments: SupplierPayment[], fyStartDate: Date): SupplierBalance => {
  const mine = purchases.filter((p) => p.supplierId === s.id)
  const myPays = payments.filter((p) => p.supplierId === s.id)
  const bought = mine.reduce((x, p) => x + p.total, 0)
  const paid = myPays.reduce((x, p) => x + p.amount, 0)
  const pendingBills = mine.filter((p) => purchasePending(p, payments) > 0 && p.dueDate)
  const nextDue = pendingBills.map((p) => p.dueDate!).sort()[0]
  const fy = fyStartDate.toISOString()
  return {
    owed: Math.max(0, s.openingBalance + bought - paid),
    nextDue,
    boughtThisYear: mine.filter((p) => p.date >= fy).reduce((x, p) => x + p.total, 0),
    paidThisYear: myPays.filter((p) => p.date >= fy).reduce((x, p) => x + p.amount, 0),
  }
}

/** Spread a payment over the chosen bills, oldest first. */
export const allocatePayment = (amount: number, bills: { id: string; pending: number }[]) => {
  let left = amount
  const out: { purchaseId: string; amount: number }[] = []
  for (const b of bills) {
    if (left <= 0) break
    const a = Math.min(left, b.pending)
    if (a > 0) out.push({ purchaseId: b.id, amount: a })
    left -= a
  }
  return out
}

/* -------------------------------- Ledger -------------------------------- */

export type MoneyCategory =
  | 'Job bills'
  | 'Counter sales'
  | 'Spare parts purchase'
  | 'Staff salaries'
  | string

export interface MoneyEvent {
  id: string
  date: string
  direction: 'in' | 'out'
  channel: MoneyChannel
  amount: number
  title: string
  sub: string
  category: MoneyCategory
  /** Route to open when the row is tapped. */
  to: string
}

const channelOf = (mode: string): MoneyChannel => (mode === 'cash' ? 'cash' : 'online')
const modeLabel: Record<string, string> = { cash: 'Cash', upi: 'UPI', card: 'Card', bank: 'Bank', cheque: 'Cheque', online: 'Online' }

/** Every rupee in or out, newest first. */
export const moneyEvents = (data: AppData): MoneyEvent[] => {
  const ev: MoneyEvent[] = []
  const jobsById = new Map(data.jobs.map((j) => [j.id, j]))
  const carsById = new Map(data.cars.map((c) => [c.id, c]))
  const custById = new Map(data.customers.map((c) => [c.id, c]))

  for (const p of data.payments) {
    const job = p.jobId ? jobsById.get(p.jobId) : undefined
    const car = job ? carsById.get(job.carId) : undefined
    const cust = custById.get(p.customerId)
    const label =
      p.kind === 'advance'
        ? `Advance · ${job?.number ?? ''} ${car?.model ?? ''}`.trim()
        : `${job?.invoice?.number ?? 'Payment'} · ${cust?.name ?? ''}`
    const to = job ? (job.invoice ? `/jobs/${job.id}/bill` : `/jobs/${job.id}`) : `/customers/${p.customerId}`
    const parts: [MoneyChannel, number][] =
      p.mode === 'split' ? [['cash', p.cashPart ?? 0], ['online', p.amount - (p.cashPart ?? 0)]] : [[channelOf(p.mode), p.amount]]
    parts.forEach(([channel, amount], i) => {
      if (amount <= 0) return
      ev.push({
        id: p.id + ':' + i,
        date: p.date,
        direction: 'in',
        channel,
        amount,
        title: label,
        sub: `${p.mode === 'split' ? (channel === 'cash' ? 'Cash' : 'Online') + ' (split)' : modeLabel[p.mode]} · ${fmtTime(p.date)}`,
        category: 'Job bills',
        to,
      })
    })
  }
  for (const s of data.counterSales) {
    ev.push({
      id: s.id,
      date: s.date,
      direction: 'in',
      channel: channelOf(s.mode),
      amount: s.total,
      title: `Counter sale · ${s.items.map((i) => i.name).join(', ')}`,
      sub: `${modeLabel[s.mode]} · ${fmtTime(s.date)}`,
      category: 'Counter sales',
      to: `/store/sales/${s.id}`,
    })
  }
  for (const e of data.entries) {
    ev.push({
      id: e.id,
      date: e.date,
      direction: e.kind === 'income' ? 'in' : 'out',
      channel: e.channel,
      amount: e.amount,
      title: e.note ? `${e.category} · ${e.note}` : e.category,
      sub: `${modeLabel[e.channel]} · ${fmtTime(e.date)}`,
      category: e.category,
      to: `/accounts/entry/${e.id}`,
    })
  }
  const supById = new Map(data.suppliers.map((s) => [s.id, s]))
  for (const p of data.supplierPayments) {
    ev.push({
      id: p.id,
      date: p.date,
      direction: 'out',
      channel: channelOf(p.mode),
      amount: p.amount,
      title: `Paid · ${supById.get(p.supplierId)?.name ?? 'Supplier'}`,
      sub: `${modeLabel[p.mode]} · ${fmtTime(p.date)}`,
      category: 'Spare parts purchase',
      to: `/suppliers/${p.supplierId}`,
    })
  }
  const staffById = new Map(data.staff.map((s) => [s.id, s]))
  for (const p of data.staffPayments) {
    const kind = p.kind === 'salary' ? 'Salary' : p.kind === 'advance' ? 'Advance' : 'Bonus'
    ev.push({
      id: p.id,
      date: p.date,
      direction: 'out',
      channel: p.channel,
      amount: p.amount,
      title: `${kind} · ${staffById.get(p.staffId)?.name ?? 'Staff'}`,
      sub: `${modeLabel[p.channel]} · ${fmtTime(p.date)}`,
      category: 'Staff salaries',
      to: `/staff/${p.staffId}`,
    })
  }
  return ev.sort((a, b) => b.date.localeCompare(a.date))
}

export interface PeriodTotals {
  income: number
  expense: number
  profit: number
  cashIn: number
  onlineIn: number
  cashOut: number
  onlineOut: number
}

export const totals = (events: MoneyEvent[]): PeriodTotals => {
  const t = { income: 0, expense: 0, profit: 0, cashIn: 0, onlineIn: 0, cashOut: 0, onlineOut: 0 }
  for (const e of events) {
    if (e.direction === 'in') {
      t.income += e.amount
      if (e.channel === 'cash') t.cashIn += e.amount
      else t.onlineIn += e.amount
    } else {
      t.expense += e.amount
      if (e.channel === 'cash') t.cashOut += e.amount
      else t.onlineOut += e.amount
    }
  }
  t.profit = t.income - t.expense
  return t
}

export const eventsBetween = (events: MoneyEvent[], from: Date, to: Date) => {
  const f = from.toISOString()
  const t = to.toISOString()
  return events.filter((e) => e.date >= f && e.date < t)
}
export const eventsOnDay = (events: MoneyEvent[], day: string) => events.filter((e) => dayKey(e.date) === day)
export const eventsInMonth = (events: MoneyEvent[], month: string) => events.filter((e) => dayKey(e.date).startsWith(month))

export const expenseByCategory = (events: MoneyEvent[]) => {
  const m = new Map<string, number>()
  for (const e of events) if (e.direction === 'out') m.set(e.category, (m.get(e.category) ?? 0) + e.amount)
  const total = [...m.values()].reduce((s, v) => s + v, 0)
  return [...m.entries()]
    .map(([name, amount]) => ({ name, amount, pct: total ? Math.round((amount / total) * 100) : 0 }))
    .sort((a, b) => b.amount - a.amount)
}

/** Cash drawer for a day: opening comes from the last closed day before it. */
export const cashDrawer = (data: AppData, events: MoneyEvent[], day: string) => {
  const prevClose = [...data.dayCloses].filter((d) => d.day < day).sort((a, b) => b.day.localeCompare(a.day))[0]
  // Without a closed day, roll forward from the configured opening cash.
  let opening = data.settings.openingCash
  if (prevClose) {
    opening = prevClose.countedCash
    const between = events.filter((e) => {
      const k = dayKey(e.date)
      return k > prevClose.day && k < day && e.channel === 'cash'
    })
    opening += between.reduce((s, e) => s + (e.direction === 'in' ? e.amount : -e.amount), 0)
  } else {
    const before = events.filter((e) => dayKey(e.date) < day && e.channel === 'cash')
    opening += before.reduce((s, e) => s + (e.direction === 'in' ? e.amount : -e.amount), 0)
  }
  const today = totals(eventsOnDay(events, day))
  const close = data.dayCloses.find((d) => d.day === day)
  return { opening, cashIn: today.cashIn, cashOut: today.cashOut, closing: opening + today.cashIn - today.cashOut, closed: close }
}

/** Bill-wise sales register rows. */
export const salesRegister = (data: AppData) =>
  data.jobs
    .filter((j) => j.invoice)
    .map((j) => {
      const b = billBreakup(j)
      const c = data.customers.find((x) => x.id === j.customerId)
      return { job: j, customer: c, ...b }
    })
