import { describe, expect, it } from 'vitest'
import { buildSeed } from '@/test/demoData'
import { allocatePayment, customerBalance, moneyEvents, oldestUnpaidJob, purchasePending, totals } from './accounts'
import { billBreakup, jobChip } from './billing'
import * as del from './deletions'
import { dueRecurringEntries } from './recurring'
import { monthPay } from './staff'
import { isLow, suggestedReorder } from './stock'
import type { Job, LedgerEntry, Staff } from './types'

const job = (over: Partial<Job> = {}): Job => ({
  id: 'j', number: 'JC-1', customerId: 'c', carId: 'v', stage: 'working', waitingParts: false, kmIn: 0, fuel: '½',
  complaints: [], notes: '', photos: [], labour: [], parts: [], gst: false, gstRate: 18, estimateNumber: 'E', createdAt: '2026-01-01T10:00:00Z',
  ...over,
})

describe('billing', () => {
  it('adds labour and parts, and splits GST into CGST + SGST', () => {
    const b = billBreakup(job({
      gst: true,
      labour: [{ id: 'l', name: 'Service', amount: 1000, done: true }],
      parts: [{ id: 'p', name: 'Oil', unit: 'Litre', qty: 3.5, rate: 400 }],
    }))
    expect(b.subtotal).toBe(2400)
    expect(b.cgst).toBe(216)
    expect(b.sgst).toBe(216)
    expect(b.total).toBe(2832)
  })

  it('has no tax on a plain bill', () => {
    expect(billBreakup(job({ labour: [{ id: 'l', name: 'x', amount: 500, done: true }] })).total).toBe(500)
  })

  it('maps stages to list chips', () => {
    expect(jobChip({ stage: 'working', waitingParts: true })).toBe('wait')
    expect(jobChip({ stage: 'ready', waitingParts: true })).toBe('ready')
    expect(jobChip({ stage: 'delivered', waitingParts: false })).toBe('done')
  })
})

describe('customer balance', () => {
  const data = buildSeed()
  it('counts only invoiced jobs as due, and keeps advances on open jobs separate', () => {
    const rajesh = customerBalance('c1', data.jobs, data.payments)
    expect(rajesh.balance).toBe(0) // old bill paid, JC-1042 not billed yet
    expect(rajesh.advanceHeld).toBe(2000)
    const anita = customerBalance('c2', data.jobs, data.payments)
    expect(anita.balance).toBe(3800)
    expect(anita.oldestDueDays).toBeGreaterThanOrEqual(17)
  })
  it('picks the oldest unpaid invoice for a new payment', () => {
    expect(oldestUnpaidJob('c2', data.jobs, data.payments)?.number).toBe('JC-0998')
  })
})

describe('suppliers', () => {
  it('spreads a payment over bills oldest first', () => {
    expect(allocatePayment(5000, [{ id: 'a', pending: 3000 }, { id: 'b', pending: 4000 }])).toEqual([
      { purchaseId: 'a', amount: 3000 },
      { purchaseId: 'b', amount: 2000 },
    ])
  })
  it('knows what is still pending on a bill', () => {
    const data = buildSeed()
    const pu1 = data.purchases.find((p) => p.id === 'pu1')!
    expect(purchasePending(pu1, data.supplierPayments)).toBe(3968)
  })
})

describe('ledger', () => {
  it('splits split payments into cash and online', () => {
    const data = buildSeed()
    data.payments = [{ id: 'x', customerId: 'c1', amount: 1000, cashPart: 300, mode: 'split', kind: 'payment', date: new Date().toISOString() }]
    data.counterSales = []
    data.entries = []
    data.supplierPayments = []
    data.staffPayments = []
    const t = totals(moneyEvents(data))
    expect(t.cashIn).toBe(300)
    expect(t.onlineIn).toBe(700)
  })
})

describe('staff pay', () => {
  const s: Staff = { id: 's', name: 'A', mobile: '9', role: 'Mechanic', salaryType: 'monthly', salary: 26000, joinedAt: '', weeklyOff: 'Sunday', active: true }
  it('cuts salary for absences and subtracts advances', () => {
    // Nov 2026 has 30 days, 5 Sundays → 25 working days → ₹1,040/day
    const m = monthPay(s, { '2026-11-02': { s: 'a' }, '2026-11-03': { s: 'h' } }, [
      { id: 'p', staffId: 's', kind: 'advance', amount: 2000, channel: 'cash', note: '', month: '2026-11', date: '' },
    ], '2026-11', '2026-11-30')
    expect(m.workingDays).toBe(25)
    expect(m.earned).toBe(26000 - 1040 * 1.5)
    expect(m.payable).toBe(26000 - 1560 - 2000)
  })
})

describe('stock', () => {
  it('flags low stock and suggests 2× minimum', () => {
    expect(isLow({ qty: 3, min: 5 })).toBe(true)
    expect(suggestedReorder({ qty: 3, min: 5 })).toBe(7)
  })
})

describe('recurring entries', () => {
  it('copies a monthly entry into the current month once', () => {
    const rent: LedgerEntry = { id: 'r', kind: 'expense', amount: 18000, category: 'Rent', channel: 'online', note: 'Shop', date: '2026-10-05T10:00:00', repeatMonthly: true }
    const now = new Date('2026-11-20T12:00:00')
    const due = dueRecurringEntries([rent], now)
    expect(due).toHaveLength(1)
    expect(due[0]!.date.slice(0, 7)).toBe('2026-11')
    expect(dueRecurringEntries([rent, { ...due[0]!, id: 'r2' }], now)).toHaveLength(0)
  })
})

describe('deletions', () => {
  const apply = (d: ReturnType<typeof buildSeed>, p: Partial<ReturnType<typeof buildSeed>>) => ({ ...d, ...p })

  it('deleting an open job returns its store parts to stock and removes its payments', () => {
    const d = buildSeed()
    const before = d.parts.find((p) => p.id === 'p3')!.qty
    const after = apply(d, del.deleteJobs(d, ['j1']))
    expect(after.jobs.some((j) => j.id === 'j1')).toBe(false)
    expect(after.payments.some((p) => p.jobId === 'j1')).toBe(false)
    expect(after.parts.find((p) => p.id === 'p3')!.qty).toBe(before + 1)
  })

  it('deleting a delivered job keeps stock as is', () => {
    const d = buildSeed()
    const qty = d.parts.map((p) => p.qty)
    const after = apply(d, del.deleteJobs(d, ['h0']))
    expect(after.parts.map((p) => p.qty)).toEqual(qty)
  })

  it('deleting a customer removes their cars, jobs and payments only', () => {
    const d = buildSeed()
    const after = apply(d, del.deleteCustomer(d, 'c1'))
    expect(after.customers.map((c) => c.id)).not.toContain('c1')
    expect(after.cars.some((c) => c.customerId === 'c1')).toBe(false)
    expect(after.jobs.some((j) => j.customerId === 'c1')).toBe(false)
    expect(after.payments.some((p) => p.customerId === 'c1')).toBe(false)
    expect(after.customers).toHaveLength(d.customers.length - 1)
    expect(after.jobs.some((j) => j.customerId === 'c2')).toBe(true)
  })

  it('deleting a supplier bill takes its stock off and undoes payments against it', () => {
    const d = buildSeed()
    const oil = d.parts.find((p) => p.id === 'p1')!.qty
    const after = apply(d, del.deletePurchase(d, 'pu1'))
    expect(after.parts.find((p) => p.id === 'p1')!.qty).toBe(oil - 20)
    expect(after.supplierPayments.some((p) => p.id === 'spy1')).toBe(false)
  })

  it('deleting a counter sale puts items back', () => {
    const d = buildSeed()
    const wipers = d.parts.find((p) => p.id === 'p6')!.qty
    const after = apply(d, del.deleteCounterSale(d, 'cs1'))
    expect(after.parts.find((p) => p.id === 'p6')!.qty).toBe(wipers + 2)
    expect(after.counterSales).toHaveLength(0)
  })

  it('deleting staff clears their attendance, payments and mechanic links', () => {
    const d = buildSeed()
    const after = apply(d, del.deleteStaff(d, 's1'))
    expect(after.staffPayments.some((p) => p.staffId === 's1')).toBe(false)
    expect(Object.values(after.attendance).some((m) => 's1' in m)).toBe(false)
    expect(after.jobs.some((j) => j.mechanicId === 's1' || j.labour.some((l) => l.mechanicId === 's1'))).toBe(false)
  })

  it('deleting a supplier keeps parts but unlinks them', () => {
    const d = buildSeed()
    const after = apply(d, del.deleteSupplier(d, 'sp1'))
    expect(after.parts).toHaveLength(d.parts.length)
    expect(after.parts.some((p) => p.supplierId === 'sp1')).toBe(false)
    expect(after.purchases.some((p) => p.supplierId === 'sp1')).toBe(false)
  })
})
