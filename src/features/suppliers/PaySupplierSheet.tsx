import { useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { useCloseSheet } from '@/app/navigation'
import { Sheet } from '@/components/layout'
import { Icon, OptionGrid, TextField, toast } from '@/components/ui'
import { purchasePending, supplierBalance } from '@/domain/accounts'
import type { SupplierPayMode } from '@/domain/types'
import { fmtDayMonth, fyStart } from '@/lib/date'
import { money, parseAmount } from '@/lib/format'
import { useAppStore } from '@/store'
import { useSupplier } from '@/store/selectors'

export function PaySupplierSheet() {
  const { id } = useParams()
  const supplier = useSupplier(id)
  const purchases = useAppStore((s) => s.purchases)
  const payments = useAppStore((s) => s.supplierPayments)
  const paySupplier = useAppStore((s) => s.paySupplier)
  const close = useCloseSheet(`/suppliers/${id}`)

  const bills = purchases
    .filter((p) => p.supplierId === id)
    .map((p) => ({ p, pending: purchasePending(p, payments) }))
    .filter((b) => b.pending > 0)
    .sort((a, b) => a.p.date.localeCompare(b.p.date))
  const [sel, setSel] = useState<Record<string, boolean>>(() => (bills[0] ? { [bills[0].p.id]: true } : {}))
  const selTotal = bills.reduce((s, b) => s + (sel[b.p.id] ? b.pending : 0), 0)
  const [amount, setAmount] = useState<string | null>(null)
  const [mode, setMode] = useState<SupplierPayMode>('upi')
  const [ref, setRef] = useState('')
  if (!supplier) return <Navigate to="/more" replace />
  const owed = supplierBalance(supplier, purchases, payments, fyStart()).owed
  const amt = amount === null ? (bills.length ? selTotal : owed) : parseAmount(amount)

  const submit = () => {
    if (amt <= 0) return toast('Enter the amount', 'error')
    paySupplier({ supplierId: supplier.id, amount: amt, mode, ref: ref || undefined, purchaseIds: bills.filter((b) => sel[b.p.id]).map((b) => b.p.id) })
    toast(`${money(amt)} paid to ${supplier.name}`)
    close()
  }

  return (
    <Sheet title="Pay supplier" sub={`${supplier.name} · you owe ${money(owed)}`} fallback={`/suppliers/${supplier.id}`} onSubmit={submit}>
      {bills.length > 0 && (
        <div>
          <div className="field__label">Which bills are you paying?</div>
          <div className="card card--flush">
            {bills.map(({ p, pending }) => {
              const on = !!sel[p.id]
              return (
                <button key={p.id} type="button" role="checkbox" aria-checked={on} onClick={() => { setSel((s) => ({ ...s, [p.id]: !on })); setAmount(null) }} className="row" style={{ width: '100%', padding: '12px 14px', border: 'none', borderBottom: '1px solid var(--line-3)', background: '#fff', textAlign: 'left', minHeight: 56 }}>
                  <span style={{ width: 24, height: 24, borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', background: on ? 'var(--ink)' : '#fff', border: `2px solid ${on ? 'var(--ink)' : 'var(--line-4)'}`, color: '#fff' }}>
                    {on && <Icon name="check" size={14} stroke={3} />}
                  </span>
                  <span className="flex-1">
                    <span className="line-row__title">{p.billNo}</span>
                    <span className="line-row__sub">{fmtDayMonth(p.date)}{p.dueDate ? ` · due ${fmtDayMonth(p.dueDate)}` : ''}</span>
                  </span>
                  <strong>{money(pending)}</strong>
                </button>
              )
            })}
          </div>
        </div>
      )}
      <div className="field">
        <label htmlFor="ps-amt" className="field__label">Amount paying</label>
        <input id="ps-amt" className="input input--big" inputMode="numeric" value={amount ?? String(amt)} onChange={(e) => setAmount(e.target.value)} />
      </div>
      <OptionGrid legend="Paid by" cols={4} value={mode} onChange={setMode} options={[{ value: 'cash', label: 'Cash' }, { value: 'upi', label: 'UPI' }, { value: 'bank', label: 'Bank' }, { value: 'cheque', label: 'Cheque' }]} />
      <TextField label="Ref. / cheque no." value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Optional" />
      <button type="submit" className="btn btn--primary">Save payment · {money(amt)}</button>
    </Sheet>
  )
}
