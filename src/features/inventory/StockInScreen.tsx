import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useSheetLinkState } from '@/app/navigation'
import { TopBar, dismissTopSheet } from '@/components/layout'
import { Field, Icon, Input, OptionGrid, Segmented, Select, TextField, toast } from '@/components/ui'
import { supplierBalance } from '@/domain/accounts'
import type { PurchaseItem, SupplierPayMode } from '@/domain/types'
import { addDays, dayKey, fromDateInput, fyStart } from '@/lib/date'
import { fileToThumb } from '@/lib/files'
import { money, money2, parseAmount } from '@/lib/format'
import { useAppStore } from '@/store'
import { purchaseTotal } from '@/store/slices/inventory'
import { PartPicker } from './PartPicker'

type Pay = 'full' | 'part' | 'credit'

/** /store/stock-in?supplier=…&part=…&items=p1:14,p2:11 */
export function StockInScreen() {
  const [params] = useSearchParams()
  const parts = useAppStore((s) => s.parts)
  const suppliers = useAppStore((s) => s.suppliers)
  const purchases = useAppStore((s) => s.purchases)
  const supplierPayments = useAppStore((s) => s.supplierPayments)
  const stockIn = useAppStore((s) => s.stockIn)
  const navigate = useNavigate()
  const sheet = useSheetLinkState()

  const initialItems = useMemo<PurchaseItem[]>(() => {
    const list: PurchaseItem[] = []
    const add = (id: string, qty: number) => {
      const p = parts.find((x) => x.id === id)
      if (p && !list.some((i) => i.partId === id)) list.push({ partId: id, qty, rate: p.buy })
    }
    params.get('items')?.split(',').forEach((s) => {
      const [id, q] = s.split(':')
      if (id) add(id, Number(q) || 1)
    })
    const one = params.get('part')
    if (one) add(one, 1)
    return list
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const [supplierId, setSupplierId] = useState(params.get('supplier') ?? suppliers[0]?.id ?? '')
  const supplier = suppliers.find((s) => s.id === supplierId)
  const [billNo, setBillNo] = useState('')
  const [date, setDate] = useState(dayKey())
  const [items, setItems] = useState<PurchaseItem[]>(initialItems)
  const [gstRate, setGstRate] = useState('18')
  const [pay, setPay] = useState<Pay>('credit')
  const [paidNow, setPaidNow] = useState('')
  const [mode, setMode] = useState<SupplierPayMode>('upi')
  const [dueDate, setDueDate] = useState(() => dayKey(addDays(new Date(), supplier?.creditDays ?? 15)))
  const [photo, setPhoto] = useState<string>()
  const [picking, setPicking] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const sub = items.reduce((s, i) => s + i.qty * i.rate, 0)
  const total = purchaseTotal(items, Number(gstRate))
  const gstAmt = total - sub
  const paid = pay === 'full' ? total : pay === 'part' ? Math.min(total, parseAmount(paidNow)) : 0
  const owed = supplier ? supplierBalance(supplier, purchases, supplierPayments, fyStart()).owed : 0
  const totalQty = items.reduce((s, i) => s + i.qty, 0)

  const setItem = (idx: number, patch: Partial<PurchaseItem>) => setItems((xs) => xs.map((x, i) => (i === idx ? { ...x, ...patch } : x)))

  const save = () => {
    if (!supplier) return toast('Pick a supplier', 'error')
    if (!items.length) return toast('Add at least one item', 'error')
    if (items.some((i) => i.qty <= 0 || i.rate <= 0)) return toast('Check quantity and rate of each item', 'error')
    stockIn({
      supplierId,
      billNo: billNo.trim() || `${supplier.name.slice(0, 3).toUpperCase()}/${Date.now().toString().slice(-4)}`,
      date: fromDateInput(date) ?? new Date().toISOString(),
      items,
      gstRate: Number(gstRate),
      paidNow: paid,
      paidMode: mode,
      dueDate: fromDateInput(dueDate),
      photo,
    })
    toast(`Purchase saved · ${totalQty} added to stock`)
    navigate('/store', { replace: true })
  }

  const note = pay === 'full' ? `Nothing pending to ${supplier?.name ?? 'supplier'} for this bill.` : `${money(total - paid)} added to what you owe ${supplier?.name ?? 'supplier'}.`

  return (
    <div className="screen screen--cta">
      <TopBar back="/store" title="Buy parts · stock in" />
      <section className="section card stack-14">
        {suppliers.length === 0 && (
          <Link to="/suppliers/new" state={sheet} className="dashed-btn">+ Add a supplier first</Link>
        )}
        <Field label="Supplier *">
          {(id) => (
            <Select
              id={id}
              value={supplierId}
              onChange={(e) => {
                setSupplierId(e.target.value)
                const s = suppliers.find((x) => x.id === e.target.value)
                setDueDate(dayKey(addDays(new Date(), s?.creditDays ?? 15)))
              }}
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {owed > 0 && <span className="eyebrow" style={{ marginTop: -8 }}>You already owe {money(owed)}</span>}
        <div className="grid-2">
          <TextField label="Their bill no." value={billNo} onChange={(e) => setBillNo(e.target.value)} placeholder="PL/2318" />
          <Field label="Bill date">{(id) => <Input id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
        </div>
        <button type="button" className="dashed-btn" onClick={() => fileRef.current?.click()}>
          {photo ? (
            <>
              <img src={photo} alt="Supplier bill" style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 6 }} /> Bill photo attached · change
            </>
          ) : (
            <>
              <Icon name="camera" /> Attach photo of supplier bill
            </>
          )}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (f) setPhoto(await fileToThumb(f, 900))
          }}
        />
      </section>

      <section aria-label="Items" className="section card">
        <div className="row-between">
          <h2 className="h2">Items · {items.length}</h2>
          <button type="button" className="link-btn" onClick={() => setPicking(true)}>
            + Add item
          </button>
        </div>
        {items.length === 0 && <p className="muted" style={{ fontSize: 13 }}>Add the parts on the supplier's bill.</p>}
        {items.map((it, idx) => {
          const p = parts.find((x) => x.id === it.partId)!
          return (
            <div key={it.partId} className="line-row" style={{ flexWrap: 'wrap' }}>
              <span className="flex-1" style={{ minWidth: '60%' }}>
                <span className="line-row__title">{p.name}</span>
                <span className="line-row__sub">
                  stock {p.qty} → {+(p.qty + it.qty).toFixed(2)}
                </span>
              </span>
              <strong>{money(it.qty * it.rate)}</strong>
              <div className="row" style={{ width: '100%', gap: 8 }}>
                <label className="sr-only" htmlFor={`q-${idx}`}>Quantity</label>
                <Input id={`q-${idx}`} inputMode="decimal" value={String(it.qty)} onChange={(e) => setItem(idx, { qty: parseAmount(e.target.value) })} style={{ height: 40, width: 80 }} />
                <span className="muted">×</span>
                <label className="sr-only" htmlFor={`r-${idx}`}>Rate</label>
                <Input id={`r-${idx}`} inputMode="decimal" value={String(it.rate)} onChange={(e) => setItem(idx, { rate: parseAmount(e.target.value) })} style={{ height: 40, width: 100 }} />
                <span className="flex-1" />
                <button type="button" className="chip__x" aria-label={`Remove ${p.name}`} onClick={() => setItems((xs) => xs.filter((_, i) => i !== idx))}>
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </div>
          )
        })}
        <div style={{ borderTop: '1px dashed var(--line-2)', marginTop: 8, paddingTop: 8 }}>
          <div className="kv">
            <span className="muted">Subtotal</span>
            <span>{money2(sub)}</span>
          </div>
          <div className="kv" style={{ alignItems: 'center' }}>
            <span className="muted row" style={{ gap: 6 }}>
              GST
              <select className="input" aria-label="GST rate" value={gstRate} onChange={(e) => setGstRate(e.target.value)} style={{ height: 32, width: 84, fontSize: 13, padding: '0 28px 0 10px' }}>
                {['0', '5', '12', '18', '28'].map((g) => (
                  <option key={g} value={g}>
                    {g}%
                  </option>
                ))}
              </select>
              (input credit)
            </span>
            <span>{money2(gstAmt)}</span>
          </div>
          <div className="kv kv--strong">
            <span>Bill total</span>
            <span>{money(total)}</span>
          </div>
        </div>
      </section>

      <section aria-label="Payment" className="section stack-14">
        <Segmented
          small
          label="Payment"
          value={pay}
          onChange={setPay}
          options={[
            { value: 'full', label: 'Paid full' },
            { value: 'part', label: 'Part paid' },
            { value: 'credit', label: 'On credit' },
          ]}
        />
        {pay === 'part' && <TextField label="Paid now" inputMode="numeric" value={paidNow} onChange={(e) => setPaidNow(e.target.value)} placeholder="₹0" />}
        {pay !== 'credit' && <OptionGrid legend="Paid by" cols={4} value={mode} onChange={setMode} options={[{ value: 'cash', label: 'Cash' }, { value: 'upi', label: 'UPI' }, { value: 'bank', label: 'Bank' }, { value: 'cheque', label: 'Cheque' }]} />}
        {pay !== 'full' && <Field label="Pay remaining by">{(id) => <Input id={id} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />}</Field>}
        {items.length > 0 && <div className={'note ' + (pay === 'full' ? 'note--green' : 'note--warn')}>{note}</div>}
      </section>

      <div className="cta-bar">
        <button type="button" className="btn btn--primary" onClick={save} disabled={!items.length}>
          Save purchase · add {+totalQty.toFixed(2)} to stock
        </button>
      </div>

      {picking && (
        <PartPicker
          parts={[...parts].sort((a, b) => Number(b.supplierId === supplierId) - Number(a.supplierId === supplierId))}
          exclude={items.map((i) => i.partId)}
          priceOf={(p) => p.buy}
          onClose={() => setPicking(false)}
          onPick={(p) => {
            setItems((xs) => [...xs, { partId: p.id, qty: Math.max(1, p.min * 2 - p.qty), rate: p.buy }])
            dismissTopSheet(() => setPicking(false))
          }}
        />
      )}
    </div>
  )
}
