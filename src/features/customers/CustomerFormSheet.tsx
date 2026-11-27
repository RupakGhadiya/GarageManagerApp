import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useCloseSheet, useOpenSheet } from '@/app/navigation'
import { Sheet, dismissTopSheet } from '@/components/layout'
import { Check, Field, Textarea, TextField, toast } from '@/components/ui'
import { useAppStore } from '@/store'
import { useCustomer } from '@/store/selectors'

const mobileOk = (m: string) => m.replace(/\D/g, '').length >= 10

/** Add (/customers/new) or edit (/customers/:id/edit) a customer. */
export function CustomerFormSheet() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const existing = useCustomer(id)
  const customers = useAppStore((s) => s.customers)
  const { addCustomer, updateCustomer } = useAppStore.getState()
  const navigate = useNavigate()
  const openSheet = useOpenSheet()
  const fallback = existing ? `/customers/${existing.id}` : '/customers'
  const close = useCloseSheet(fallback)

  const [f, setF] = useState({
    name: existing?.name ?? '',
    mobile: existing?.mobile ?? '',
    altMobile: existing?.altMobile ?? '',
    whatsappSame: existing?.whatsappSame ?? true,
    address: existing?.address ?? '',
    city: existing?.city ?? 'Pune',
    pin: existing?.pin ?? '',
    gstin: existing?.gstin ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))

  const save = (next: 'close' | 'car') => {
    const e: Record<string, string> = {}
    if (!f.name.trim()) e.name = 'Enter the name.'
    if (!mobileOk(f.mobile)) e.mobile = 'Enter a 10-digit mobile no.'
    const dup = customers.find((c) => c.id !== existing?.id && c.mobile.replace(/\D/g, '').slice(-10) === f.mobile.replace(/\D/g, '').slice(-10))
    if (!e.mobile && dup) e.mobile = `Already saved as ${dup.name}.`
    setErrors(e)
    if (Object.keys(e).length) return
    const input = { ...f, mobile: f.mobile.replace(/\D/g, '').slice(-10), altMobile: f.altMobile || undefined, gstin: f.gstin.toUpperCase() || undefined }
    if (existing) {
      updateCustomer(existing.id, input)
      toast('Customer updated')
      close()
      return
    }
    const c = addCustomer(input)
    toast(`${c.name} added`)
    const then = params.get('then')
    if (next === 'car') dismissTopSheet(() => openSheet(`/customers/${c.id}/cars/new${then ? '?then=' + then : ''}`, { replace: true }))
    else dismissTopSheet(() => navigate(`/customers/${c.id}`, { replace: true }))
  }

  return (
    <Sheet title={existing ? 'Edit customer' : 'New customer'} fallback={fallback} onSubmit={() => save('car')}>
      <TextField label="Full name *" value={f.name} onChange={(e) => set('name', e.target.value)} error={errors.name} placeholder="e.g. Rajesh Patil" autoFocus />
      <div className="grid-2">
        <TextField label="Mobile no. *" type="tel" inputMode="tel" value={f.mobile} onChange={(e) => set('mobile', e.target.value)} error={errors.mobile} placeholder="98220 45127" />
        <TextField label="Other mobile" type="tel" inputMode="tel" value={f.altMobile} onChange={(e) => set('altMobile', e.target.value)} placeholder="Optional" />
      </div>
      <Check checked={f.whatsappSame} onChange={(v) => set('whatsappSame', v)}>Same number is on WhatsApp</Check>
      <Field label="Address">{(fid) => <Textarea id={fid} rows={2} value={f.address} onChange={(e) => set('address', e.target.value)} placeholder="House / street, area" />}</Field>
      <div className="grid-2">
        <TextField label="City" value={f.city} onChange={(e) => set('city', e.target.value)} />
        <TextField label="PIN code" inputMode="numeric" value={f.pin} onChange={(e) => set('pin', e.target.value)} placeholder="411038" />
      </div>
      <TextField label="Customer GSTIN" hint="(for business customers)" value={f.gstin} onChange={(e) => set('gstin', e.target.value)} placeholder="Optional" />
      {existing ? (
        <button type="button" className="btn btn--primary" onClick={() => save('close')}>Save changes</button>
      ) : (
        <div className="grid-2">
          <button type="button" className="btn btn--outline" onClick={() => save('close')}>Save only</button>
          <button type="submit" className="btn btn--primary">Next: add car</button>
        </div>
      )}
    </Sheet>
  )
}
