import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useCloseSheet } from '@/app/navigation'
import { Sheet, dismissTopSheet } from '@/components/layout'
import { Field, Input, OptionGrid, TextField, toast } from '@/components/ui'
import type { Fuel } from '@/domain/types'
import { fromDateInput, toDateInput } from '@/lib/date'
import { parseAmount, plate } from '@/lib/format'
import { useAppStore } from '@/store'
import { useCar, useCustomer } from '@/store/selectors'

const FUELS: Fuel[] = ['Petrol', 'Diesel', 'CNG', 'EV', 'Hybrid']

/** Add (/customers/:id/cars/new) or edit (/cars/:carId/edit) a car. */
export function CarFormSheet() {
  const { id, carId } = useParams()
  const [params] = useSearchParams()
  const existing = useCar(carId)
  const customer = useCustomer(existing?.customerId ?? id)
  const cars = useAppStore((s) => s.cars)
  const { addCar, updateCar } = useAppStore.getState()
  const navigate = useNavigate()
  const fallback = existing ? `/cars/${existing.id}` : `/customers/${id}`
  const close = useCloseSheet(fallback)

  const [f, setF] = useState({
    number: existing?.number ?? '',
    make: existing?.make ?? '',
    model: existing?.model ?? '',
    variant: existing?.variant ?? '',
    year: existing?.year ? String(existing.year) : '',
    fuel: existing?.fuel ?? ('Petrol' as Fuel),
    km: existing ? String(existing.km) : '',
    colour: existing?.colour ?? '',
    chassisNo: existing?.chassisNo ?? '',
    engineNo: existing?.engineNo ?? '',
    insuranceExpiry: toDateInput(existing?.insuranceExpiry),
    pucExpiry: toDateInput(existing?.pucExpiry),
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))

  if (!customer) return null

  const submit = () => {
    const e: Record<string, string> = {}
    if (f.number.replace(/\s/g, '').length < 6) e.number = 'Enter the car number.'
    const dup = cars.find((c) => c.id !== existing?.id && c.number.replace(/\s/g, '') === plate(f.number).replace(/\s/g, ''))
    if (!e.number && dup) e.number = 'This car number is already saved.'
    if (!f.make.trim()) e.make = 'Required'
    if (!f.model.trim()) e.model = 'Required'
    if (f.km === '') e.km = 'Enter KM'
    setErrors(e)
    if (Object.keys(e).length) return
    const input = {
      customerId: customer.id,
      number: f.number,
      make: f.make.trim(),
      model: f.model.trim(),
      variant: f.variant.trim() || undefined,
      year: f.year ? Number(f.year) : undefined,
      fuel: f.fuel,
      km: parseAmount(f.km),
      colour: f.colour.trim() || undefined,
      chassisNo: f.chassisNo.trim() || undefined,
      engineNo: f.engineNo.trim() || undefined,
      insuranceExpiry: fromDateInput(f.insuranceExpiry),
      pucExpiry: fromDateInput(f.pucExpiry),
    }
    if (existing) {
      updateCar(existing.id, input)
      toast('Car updated')
      close()
      return
    }
    const car = addCar(input)
    toast(`${car.number} added`)
    dismissTopSheet(() => navigate(params.get('then') === 'job' ? `/jobs/new?car=${car.id}` : `/cars/${car.id}`, { replace: true }))
  }

  return (
    <Sheet title={existing ? 'Edit car' : 'Add car'} sub={`For ${customer.name}`} fallback={fallback} onSubmit={submit}>
      <TextField label="Car number *" value={f.number} onChange={(e) => set('number', e.target.value.toUpperCase())} onBlur={() => set('number', plate(f.number))} error={errors.number} placeholder="MH 12 AB 1234" autoFocus />
      <div className="grid-2">
        <TextField label="Company *" value={f.make} onChange={(e) => set('make', e.target.value)} error={errors.make} placeholder="Maruti" />
        <TextField label="Model *" value={f.model} onChange={(e) => set('model', e.target.value)} error={errors.model} placeholder="Swift" />
        <TextField label="Variant" value={f.variant} onChange={(e) => set('variant', e.target.value)} placeholder="VXi" />
        <TextField label="Year" inputMode="numeric" value={f.year} onChange={(e) => set('year', e.target.value)} placeholder="2019" />
      </div>
      <OptionGrid legend="Fuel" cols={5} value={f.fuel} onChange={(v) => set('fuel', v)} options={FUELS.map((x) => ({ value: x, label: x }))} />
      <div className="grid-2">
        <TextField label="KM driven *" inputMode="numeric" value={f.km} onChange={(e) => set('km', e.target.value)} error={errors.km} placeholder="48,230" />
        <TextField label="Colour" value={f.colour} onChange={(e) => set('colour', e.target.value)} placeholder="White" />
      </div>
      <div className="grid-2">
        <TextField label="Chassis no." hint="(optional)" value={f.chassisNo} onChange={(e) => set('chassisNo', e.target.value.toUpperCase())} />
        <TextField label="Engine no." hint="(optional)" value={f.engineNo} onChange={(e) => set('engineNo', e.target.value.toUpperCase())} />
      </div>
      <div className="grid-2">
        <Field label="Insurance expiry">{(fid) => <Input id={fid} type="date" value={f.insuranceExpiry} onChange={(e) => set('insuranceExpiry', e.target.value)} />}</Field>
        <Field label="PUC expiry">{(fid) => <Input id={fid} type="date" value={f.pucExpiry} onChange={(e) => set('pucExpiry', e.target.value)} />}</Field>
      </div>
      <div className="note note--blue">You'll get an alert to remind the customer on WhatsApp before insurance and PUC expire.</div>
      <button type="submit" className="btn btn--primary">{existing ? 'Save changes' : params.get('then') === 'job' ? 'Save car & open job card' : 'Save car'}</button>
    </Sheet>
  )
}
