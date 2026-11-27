import { allocatePayment, purchasePending } from '@/domain/accounts'
import { nowISO } from '@/lib/date'
import { uid } from '@/lib/id'
import type { ID, Supplier, SupplierPayMode, SupplierPayment } from '@/domain/types'
import type { Slice } from '../types'

export type NewSupplier = Omit<Supplier, 'id' | 'createdAt'>

export interface SupplierSlice {
  addSupplier: (input: NewSupplier) => Supplier
  updateSupplier: (id: ID, patch: Partial<NewSupplier>) => void
  /** Pays a supplier; the amount is spread over the chosen bills, oldest first. */
  paySupplier: (input: { supplierId: ID; amount: number; mode: SupplierPayMode; ref?: string; purchaseIds: ID[] }) => SupplierPayment
}

export const createSupplierSlice: Slice<SupplierSlice> = (set, get) => ({
  addSupplier: (input) => {
    const s: Supplier = { ...input, id: uid(), createdAt: nowISO() }
    set((st) => ({ suppliers: [s, ...st.suppliers] }))
    return s
  },
  updateSupplier: (id, patch) => set((st) => ({ suppliers: st.suppliers.map((s) => (s.id === id ? { ...s, ...patch } : s)) })),
  paySupplier: ({ supplierId, amount, mode, ref, purchaseIds }) => {
    const { purchases, supplierPayments } = get()
    const bills = purchases
      .filter((p) => purchaseIds.includes(p.id))
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((p) => ({ id: p.id, pending: purchasePending(p, supplierPayments) }))
    const payment: SupplierPayment = { id: uid(), supplierId, amount, mode, ref, allocations: allocatePayment(amount, bills), date: nowISO() }
    set((st) => ({ supplierPayments: [payment, ...st.supplierPayments] }))
    return payment
  },
})
