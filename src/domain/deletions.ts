/**
 * Deleting records safely. Each function takes the whole data set and returns
 * only the collections that change, so linked records never point at nothing
 * and stock / accounts stay correct.
 */
import type { AppData, ID } from './types'

type Patch = Partial<AppData>

/** Apply patches one after another. */
const chain = (data: AppData, ...steps: ((d: AppData) => Patch)[]): Patch => {
  let cur = data
  let out: Patch = {}
  for (const step of steps) {
    const p = step(cur)
    cur = { ...cur, ...p }
    out = { ...out, ...p }
  }
  return out
}

/**
 * Job cards + their payments. Store parts go back on the shelf for jobs that
 * were not delivered (the car never left with them); delivered jobs keep stock as is.
 */
export const deleteJobs = (data: AppData, jobIds: ID[]): Patch => {
  const ids = new Set(jobIds)
  if (!ids.size) return {}
  const back = new Map<ID, number>()
  for (const j of data.jobs)
    if (ids.has(j.id) && j.stage !== 'delivered')
      for (const p of j.parts) if (p.partId) back.set(p.partId, (back.get(p.partId) ?? 0) + p.qty)
  return {
    jobs: data.jobs.filter((j) => !ids.has(j.id)),
    payments: data.payments.filter((p) => !p.jobId || !ids.has(p.jobId)),
    parts: back.size ? data.parts.map((p) => (back.has(p.id) ? { ...p, qty: +(p.qty + back.get(p.id)!).toFixed(2) } : p)) : data.parts,
    // Usage history for these jobs goes with them.
    stockMoves: data.stockMoves.filter((m) => !(m.type === 'job' && m.refId && ids.has(m.refId))),
  }
}

export const deleteCar = (data: AppData, carId: ID): Patch =>
  chain(
    data,
    (d) => deleteJobs(d, d.jobs.filter((j) => j.carId === carId).map((j) => j.id)),
    (d) => ({ cars: d.cars.filter((c) => c.id !== carId) }),
  )

export const deleteCustomer = (data: AppData, customerId: ID): Patch =>
  chain(
    data,
    (d) => deleteJobs(d, d.jobs.filter((j) => j.customerId === customerId).map((j) => j.id)),
    (d) => ({
      cars: d.cars.filter((c) => c.customerId !== customerId),
      payments: d.payments.filter((p) => p.customerId !== customerId),
      customers: d.customers.filter((c) => c.id !== customerId),
    }),
  )

export const deletePayment = (data: AppData, paymentId: ID): Patch => ({ payments: data.payments.filter((p) => p.id !== paymentId) })

/** A part leaves the store. Job and bill lines keep their own name and rate, so old bills stay intact. */
export const deletePart = (data: AppData, partId: ID): Patch => ({
  parts: data.parts.filter((p) => p.id !== partId),
  stockMoves: data.stockMoves.filter((m) => m.partId !== partId),
})

/** A supplier bill: its stock comes off the shelf and payments made against it are undone. */
export const deletePurchase = (data: AppData, purchaseId: ID): Patch => {
  const pu = data.purchases.find((p) => p.id === purchaseId)
  if (!pu) return {}
  const qty = new Map(pu.items.map((i) => [i.partId, i.qty]))
  return {
    purchases: data.purchases.filter((p) => p.id !== purchaseId),
    parts: data.parts.map((p) => (qty.has(p.id) ? { ...p, qty: +(p.qty - qty.get(p.id)!).toFixed(2) } : p)),
    stockMoves: data.stockMoves.filter((m) => !(m.type === 'purchase' && m.refId === purchaseId)),
    supplierPayments: data.supplierPayments
      .map((sp) => {
        const a = sp.allocations.find((x) => x.purchaseId === purchaseId)
        return a ? { ...sp, amount: sp.amount - a.amount, allocations: sp.allocations.filter((x) => x.purchaseId !== purchaseId) } : sp
      })
      .filter((sp) => sp.amount > 0),
  }
}

export const deleteSupplierPayment = (data: AppData, paymentId: ID): Patch => ({
  supplierPayments: data.supplierPayments.filter((p) => p.id !== paymentId),
})

export const deleteSupplier = (data: AppData, supplierId: ID): Patch =>
  chain(
    data,
    (d) => ({
      purchases: d.purchases.filter((p) => p.supplierId !== supplierId),
      supplierPayments: d.supplierPayments.filter((p) => p.supplierId !== supplierId),
      // Stock already bought stays on the shelf; only the link to the supplier goes.
      parts: d.parts.map((p) => (p.supplierId === supplierId ? { ...p, supplierId: undefined } : p)),
      suppliers: d.suppliers.filter((s) => s.id !== supplierId),
    }),
  )

/** A counter sale: items go back to stock. */
export const deleteCounterSale = (data: AppData, saleId: ID): Patch => {
  const sale = data.counterSales.find((s) => s.id === saleId)
  if (!sale) return {}
  const qty = new Map(sale.items.map((i) => [i.partId, i.qty]))
  return {
    counterSales: data.counterSales.filter((s) => s.id !== saleId),
    parts: data.parts.map((p) => (qty.has(p.id) ? { ...p, qty: +(p.qty + qty.get(p.id)!).toFixed(2) } : p)),
    stockMoves: data.stockMoves.filter((m) => !(m.type === 'counter' && m.refId === saleId)),
  }
}

export const deleteStaffPayment = (data: AppData, paymentId: ID): Patch => ({
  staffPayments: data.staffPayments.filter((p) => p.id !== paymentId),
})

export const deleteStaff = (data: AppData, staffId: ID): Patch => ({
  staff: data.staff.filter((s) => s.id !== staffId),
  staffPayments: data.staffPayments.filter((p) => p.staffId !== staffId),
  attendance: Object.fromEntries(
    Object.entries(data.attendance).map(([day, marks]) => {
      const { [staffId]: _gone, ...rest } = marks
      return [day, rest]
    }),
  ),
  // Work they did stays on old job cards, just without a mechanic name.
  jobs: data.jobs.map((j) =>
    j.mechanicId === staffId || j.labour.some((l) => l.mechanicId === staffId)
      ? { ...j, mechanicId: j.mechanicId === staffId ? undefined : j.mechanicId, labour: j.labour.map((l) => (l.mechanicId === staffId ? { ...l, mechanicId: undefined } : l)) }
      : j,
  ),
})

/* ------------------------- What will be removed ------------------------- */

export interface Impact {
  cars: number
  jobs: number
  payments: number
  paymentTotal: number
}

export const customerImpact = (data: AppData, customerId: ID): Impact => {
  const pays = data.payments.filter((p) => p.customerId === customerId)
  return {
    cars: data.cars.filter((c) => c.customerId === customerId).length,
    jobs: data.jobs.filter((j) => j.customerId === customerId).length,
    payments: pays.length,
    paymentTotal: pays.reduce((s, p) => s + p.amount, 0),
  }
}

export const carImpact = (data: AppData, carId: ID): Impact => {
  const jobIds = new Set(data.jobs.filter((j) => j.carId === carId).map((j) => j.id))
  const pays = data.payments.filter((p) => p.jobId && jobIds.has(p.jobId))
  return { cars: 1, jobs: jobIds.size, payments: pays.length, paymentTotal: pays.reduce((s, p) => s + p.amount, 0) }
}

/** "1 car, 2 job cards and 3 payments (₹4,500)" — only the parts that exist. */
export const describeImpact = (i: Impact, money: (n: number) => string, withCars = true): string => {
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`
  const parts = [
    withCars && i.cars ? n(i.cars, 'car', 'cars') : '',
    i.jobs ? n(i.jobs, 'job card', 'job cards') : '',
    i.payments ? `${n(i.payments, 'payment', 'payments')} (${money(i.paymentTotal)})` : '',
  ].filter(Boolean)
  return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : (parts[0] ?? '')
}
