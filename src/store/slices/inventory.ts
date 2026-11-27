import { nowISO } from '@/lib/date'
import { uid } from '@/lib/id'
import type { CounterSale, ID, Part, Purchase, PurchaseItem, SupplierPayMode } from '@/domain/types'
import type { Slice } from '../types'

export type NewPart = Omit<Part, 'id' | 'createdAt'>

export interface StockInInput {
  supplierId: ID
  billNo: string
  date: string
  items: PurchaseItem[]
  gstRate: number
  paidNow: number
  paidMode: SupplierPayMode
  dueDate?: string
  photo?: string
}

export interface InventorySlice {
  addPart: (input: NewPart) => Part
  updatePart: (id: ID, patch: Partial<Omit<NewPart, 'qty'>>) => void
  adjustStock: (partId: ID, newQty: number, note: string) => void
  stockIn: (input: StockInInput) => Purchase
  counterSale: (input: Omit<CounterSale, 'id' | 'number' | 'date' | 'total'>) => CounterSale
}

export const purchaseTotal = (items: PurchaseItem[], gstRate: number): number =>
  Math.round(items.reduce((s, i) => s + i.qty * i.rate, 0) * (1 + gstRate / 100))

export const createInventorySlice: Slice<InventorySlice> = (set, get) => ({
  addPart: (input) => {
    const part: Part = { ...input, id: uid(), createdAt: nowISO() }
    set((s) => ({
      parts: [part, ...s.parts],
      stockMoves: part.qty
        ? [{ id: uid(), partId: part.id, qty: part.qty, type: 'opening' as const, note: 'Opening stock', date: nowISO() }, ...s.stockMoves]
        : s.stockMoves,
    }))
    return part
  },

  updatePart: (id, patch) => set((s) => ({ parts: s.parts.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),

  adjustStock: (partId, newQty, note) => {
    const part = get().parts.find((p) => p.id === partId)
    if (!part || part.qty === newQty) return
    set((s) => ({
      parts: s.parts.map((p) => (p.id === partId ? { ...p, qty: newQty } : p)),
      stockMoves: [{ id: uid(), partId, qty: newQty - part.qty, type: 'adjust' as const, note: note || 'Count adjusted', date: nowISO() }, ...s.stockMoves],
    }))
  },

  stockIn: (input) => {
    const supplier = get().suppliers.find((x) => x.id === input.supplierId)
    const total = purchaseTotal(input.items, input.gstRate)
    const purchase: Purchase = {
      id: uid(),
      supplierId: input.supplierId,
      billNo: input.billNo,
      date: input.date,
      items: input.items,
      gstRate: input.gstRate,
      total,
      dueDate: input.paidNow >= total ? undefined : input.dueDate,
      photo: input.photo,
    }
    const qtyBy = new Map<string, PurchaseItem>()
    input.items.forEach((i) => qtyBy.set(i.partId, i))
    set((s) => ({
      purchases: [purchase, ...s.purchases],
      parts: s.parts.map((p) => {
        const it = qtyBy.get(p.id)
        return it ? { ...p, qty: p.qty + it.qty, buy: it.rate } : p
      }),
      stockMoves: [
        ...input.items.map((i) => ({
          id: uid(),
          partId: i.partId,
          qty: i.qty,
          type: 'purchase' as const,
          refId: purchase.id,
          note: `Bought · ${supplier?.name ?? 'Supplier'} · ${input.billNo}`,
          date: input.date,
        })),
        ...s.stockMoves,
      ],
    }))
    if (input.paidNow > 0)
      set((s) => ({
        supplierPayments: [
          {
            id: uid(),
            supplierId: input.supplierId,
            amount: Math.min(input.paidNow, total),
            mode: input.paidMode,
            allocations: [{ purchaseId: purchase.id, amount: Math.min(input.paidNow, total) }],
            date: nowISO(),
          },
          ...s.supplierPayments,
        ],
      }))
    return purchase
  },

  counterSale: (input) => {
    const sub = input.items.reduce((s, i) => s + i.qty * i.rate, 0)
    const n = get().settings.nextCounterNo
    const sale: CounterSale = {
      ...input,
      id: uid(),
      number: `CS-${String(n).padStart(4, '0')}`,
      total: Math.round(input.gst ? sub * (1 + get().settings.defaultGstRate / 100) : sub),
      date: nowISO(),
    }
    const qtyBy = new Map(input.items.map((i) => [i.partId, i.qty]))
    set((s) => ({
      counterSales: [sale, ...s.counterSales],
      parts: s.parts.map((p) => (qtyBy.has(p.id) ? { ...p, qty: p.qty - qtyBy.get(p.id)! } : p)),
      stockMoves: [
        ...input.items.map((i) => ({ id: uid(), partId: i.partId, qty: -i.qty, type: 'counter' as const, refId: sale.id, note: `Counter sale · ${sale.number}`, date: sale.date })),
        ...s.stockMoves,
      ],
      settings: { ...s.settings, nextCounterNo: n + 1 },
    }))
    return sale
  },
})
