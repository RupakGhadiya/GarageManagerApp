import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useCloseSheet } from '@/app/navigation'
import { Sheet, dismissTopSheet } from '@/components/layout'
import { ChipSelect, Field, OptionGrid, Select, TextField, toast } from '@/components/ui'
import type { PartCategory } from '@/domain/types'
import { money, parseAmount } from '@/lib/format'
import { useAppStore } from '@/store'
import { usePart } from '@/store/selectors'

const CATS: PartCategory[] = ['Filters', 'Oils', 'Brakes', 'Electrical', 'Suspension', 'Body', 'Other']
const UNITS = ['Piece', 'Litre', 'Set', 'Kg']
const GST = ['0', '5', '12', '18', '28'] as const

/** /store/parts/new or /store/parts/:id/edit */
export function PartFormSheet() {
  const { id } = useParams()
  const existing = usePart(id)
  const suppliers = useAppStore((s) => s.suppliers)
  const parts = useAppStore((s) => s.parts)
  const { addPart, updatePart } = useAppStore.getState()
  const navigate = useNavigate()
  const fallback = existing ? `/store/parts/${existing.id}` : '/store'
  const close = useCloseSheet(fallback)

  const [f, setF] = useState({
    name: existing?.name ?? '',
    code: existing?.code ?? '',
    unit: existing?.unit ?? 'Piece',
    category: existing?.category ?? ('Filters' as PartCategory),
    brand: existing?.brand ?? '',
    buy: existing ? String(existing.buy) : '',
    sell: existing ? String(existing.sell) : '',
    gstRate: String(existing?.gstRate ?? 18) as (typeof GST)[number],
    hsn: existing?.hsn ?? '',
    qty: existing ? String(existing.qty) : '',
    min: existing ? String(existing.min) : '',
    rack: existing?.rack ?? '',
    fits: existing?.fits ?? '',
    supplierId: existing?.supplierId ?? suppliers[0]?.id ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))
  const buy = parseAmount(f.buy)
  const sell = parseAmount(f.sell)

  const submit = () => {
    const e: Record<string, string> = {}
    if (!f.name.trim()) e.name = 'Enter the part name.'
    if (buy <= 0) e.buy = 'Required'
    if (sell <= 0) e.sell = 'Required'
    if (f.code && parts.some((p) => p.id !== existing?.id && p.code.toLowerCase() === f.code.trim().toLowerCase())) e.code = 'Part no. already used'
    setErrors(e)
    if (Object.keys(e).length) return
    const input = {
      name: f.name.trim(),
      code: f.code.trim() || f.name.trim().slice(0, 3).toUpperCase() + '-' + Date.now().toString().slice(-4),
      unit: f.unit,
      category: f.category,
      brand: f.brand.trim() || undefined,
      buy,
      sell,
      gstRate: Number(f.gstRate),
      hsn: f.hsn.trim() || undefined,
      min: parseAmount(f.min),
      rack: f.rack.trim() || undefined,
      fits: f.fits.trim() || undefined,
      supplierId: f.supplierId || undefined,
    }
    if (existing) {
      updatePart(existing.id, input)
      toast('Part updated')
      close()
    } else {
      const p = addPart({ ...input, qty: parseAmount(f.qty) })
      toast(`${p.name} added to store`)
      dismissTopSheet(() => navigate(`/store/parts/${p.id}`, { replace: true }))
    }
  }

  return (
    <Sheet title={existing ? 'Edit spare part' : 'New spare part'} fallback={fallback} onSubmit={submit}>
      <TextField label="Part name *" value={f.name} onChange={(e) => set('name', e.target.value)} error={errors.name} placeholder="e.g. Cabin AC filter – Swift" autoFocus />
      <div className="grid-2">
        <TextField label="Part no. / barcode" value={f.code} onChange={(e) => set('code', e.target.value.toUpperCase())} error={errors.code} placeholder="CF-MS-95860" />
        <Field label="Unit">
          {(fid) => (
            <Select id={fid} value={f.unit} onChange={(e) => set('unit', e.target.value)}>
              {UNITS.map((u) => <option key={u}>{u}</option>)}
            </Select>
          )}
        </Field>
      </div>
      <ChipSelect legend="Category" options={CATS.map((c) => ({ value: c, label: c }))} selected={[f.category]} onToggle={(c) => set('category', c)} />
      <div className="grid-2">
        <TextField label="Buying price *" inputMode="decimal" value={f.buy} onChange={(e) => set('buy', e.target.value)} error={errors.buy} placeholder="₹0" />
        <TextField label="Selling price *" inputMode="decimal" value={f.sell} onChange={(e) => set('sell', e.target.value)} error={errors.sell} placeholder="₹0" />
      </div>
      {buy > 0 && sell > 0 && (
        <div className={'note ' + (sell >= buy ? 'note--green' : 'note--red')}>
          Margin {money(sell - buy)} · {Math.round(((sell - buy) / buy) * 100)}%
        </div>
      )}
      <OptionGrid legend="GST rate" cols={5} value={f.gstRate} onChange={(v) => set('gstRate', v)} options={GST.map((g) => ({ value: g, label: g + '%' }))} />
      <div className="grid-2">
        <TextField label="HSN" value={f.hsn} onChange={(e) => set('hsn', e.target.value)} placeholder="8421" />
        <TextField label="Brand" value={f.brand} onChange={(e) => set('brand', e.target.value)} placeholder="Optional" />
      </div>
      <div className="grid-3">
        {existing ? (
          <TextField label="Stock now" value={String(existing.qty)} readOnly title="Use Stock in or Adjust count to change stock" />
        ) : (
          <TextField label="Stock now" inputMode="decimal" value={f.qty} onChange={(e) => set('qty', e.target.value)} placeholder="0" />
        )}
        <TextField label="Alert below" inputMode="decimal" value={f.min} onChange={(e) => set('min', e.target.value)} placeholder="3" />
        <TextField label="Rack / bin" value={f.rack} onChange={(e) => set('rack', e.target.value)} placeholder="Bin C2" />
      </div>
      <TextField label="Fits cars" value={f.fits} onChange={(e) => set('fits', e.target.value)} placeholder="Swift, Dzire" />
      <Field label="Supplier">
        {(fid) => (
          <Select id={fid} value={f.supplierId} onChange={(e) => set('supplierId', e.target.value)}>
            <option value="">— None —</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <button type="submit" className="btn btn--primary">{existing ? 'Save changes' : 'Save part'}</button>
    </Sheet>
  )
}
