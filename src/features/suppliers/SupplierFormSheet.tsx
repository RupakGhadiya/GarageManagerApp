import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useCloseSheet } from '@/app/navigation'
import { Sheet, dismissTopSheet } from '@/components/layout'
import { ChipSelect, TextField, toast } from '@/components/ui'
import { parseAmount } from '@/lib/format'
import { useAppStore } from '@/store'
import { useSupplier } from '@/store/selectors'

const KINDS = ['Spare parts', 'Oils & lubricants', 'Filters', 'Tyres', 'Batteries', 'Electricals']

/** /suppliers/new or /suppliers/:id/edit */
export function SupplierFormSheet() {
  const { id } = useParams()
  const existing = useSupplier(id)
  const { addSupplier, updateSupplier } = useAppStore.getState()
  const navigate = useNavigate()
  const fallback = existing ? `/suppliers/${existing.id}` : '/more'
  const close = useCloseSheet(fallback)
  const [f, setF] = useState({
    name: existing?.name ?? '',
    person: existing?.person ?? '',
    mobile: existing?.mobile ?? '',
    gstin: existing?.gstin ?? '',
    address: existing?.address ?? '',
    kinds: existing?.kinds ?? ['Spare parts'],
    creditDays: String(existing?.creditDays ?? 15),
    openingBalance: String(existing?.openingBalance ?? 0),
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))

  const submit = () => {
    const e: Record<string, string> = {}
    if (!f.name.trim()) e.name = 'Enter the shop / company name.'
    if (f.mobile.replace(/\D/g, '').length < 10) e.mobile = 'Enter a 10-digit mobile no.'
    setErrors(e)
    if (Object.keys(e).length) return
    const input = {
      name: f.name.trim(),
      person: f.person.trim() || undefined,
      mobile: f.mobile.replace(/\D/g, '').slice(-10),
      gstin: f.gstin.trim().toUpperCase() || undefined,
      address: f.address.trim() || undefined,
      kinds: f.kinds,
      creditDays: parseAmount(f.creditDays),
      openingBalance: parseAmount(f.openingBalance),
    }
    if (existing) {
      updateSupplier(existing.id, input)
      toast('Supplier updated')
      close()
    } else {
      const s = addSupplier(input)
      toast(`${s.name} added`)
      dismissTopSheet(() => navigate(`/suppliers/${s.id}`, { replace: true }))
    }
  }

  return (
    <Sheet title={existing ? 'Edit supplier' : 'New supplier'} fallback={fallback} onSubmit={submit}>
      <TextField label="Shop / company name *" value={f.name} onChange={(e) => set('name', e.target.value)} error={errors.name} placeholder="e.g. Shree Auto Parts" autoFocus />
      <div className="grid-2">
        <TextField label="Contact person" value={f.person} onChange={(e) => set('person', e.target.value)} placeholder="Name" />
        <TextField label="Mobile / WhatsApp *" type="tel" value={f.mobile} onChange={(e) => set('mobile', e.target.value)} error={errors.mobile} placeholder="94220 11873" />
      </div>
      <TextField label="GSTIN" hint="(for input tax credit)" value={f.gstin} onChange={(e) => set('gstin', e.target.value)} placeholder="Optional" />
      <TextField label="Address" value={f.address} onChange={(e) => set('address', e.target.value)} placeholder="Area, city" />
      <ChipSelect soft legend="What do they supply?" options={KINDS.map((k) => ({ value: k, label: k }))} selected={f.kinds} onToggle={(k) => set('kinds', f.kinds.includes(k) ? f.kinds.filter((x) => x !== k) : [...f.kinds, k])} />
      <div className="grid-2">
        <TextField label="Credit days" inputMode="numeric" value={f.creditDays} onChange={(e) => set('creditDays', e.target.value)} />
        <TextField label="Old balance you owe" inputMode="numeric" value={f.openingBalance} onChange={(e) => set('openingBalance', e.target.value)} />
      </div>
      <button type="submit" className="btn btn--primary">{existing ? 'Save changes' : 'Save supplier'}</button>
    </Sheet>
  )
}
