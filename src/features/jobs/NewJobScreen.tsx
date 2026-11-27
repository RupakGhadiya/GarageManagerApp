import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useSheetLinkState } from '@/app/navigation'
import { TopBar } from '@/components/layout'
import { ChipSelect, Check, Field, Icon, Input, OptionGrid, Segmented, TextField, toast } from '@/components/ui'
import { customerBalance, lastVisit } from '@/domain/accounts'
import type { FuelLevel, Job, PayMode } from '@/domain/types'
import { addDays, dayKey, fromDateTimeInput, toDateTimeInput } from '@/lib/date'
import { fileToThumb } from '@/lib/files'
import { money, num, parseAmount } from '@/lib/format'
import { openWhatsApp } from '@/lib/whatsapp'
import { getAppData, useAppData, useAppStore } from '@/store'
import { carTitle } from '@/store/selectors'
import { buildMessage } from '../payments/messages'

const COMPLAINTS = ['General service', 'Brake noise', 'AC not cooling', 'Engine noise', 'Pickup low', 'Clutch hard', 'Battery weak', 'Oil leak', 'Wheel alignment', 'Denting / painting']
const FUELS: FuelLevel[] = ['E', '¼', '½', '¾', 'F']
const PHOTO_SLOTS = ['Front', 'Back', 'Sides', 'Dashboard']

const defaultDelivery = () => {
  const d = addDays(new Date(), 1)
  d.setHours(18, 0, 0, 0)
  return toDateTimeInput(d.toISOString())
}

/** Re-mounts the form when a car is passed in (e.g. right after adding a new car). */
export function NewJobScreen() {
  const [params] = useSearchParams()
  return <NewJobForm key={(params.get('car') ?? '') + (params.get('repeat') ?? '')} />
}

function NewJobForm() {
  const data = useAppData()
  const createJob = useAppStore((s) => s.createJob)
  const navigate = useNavigate()
  const sheet = useSheetLinkState()
  const [params] = useSearchParams()
  const repeatOf = data.jobs.find((j) => j.id === params.get('repeat'))

  const [carId, setCarId] = useState<string | undefined>(params.get('car') ?? repeatOf?.carId ?? undefined)
  const car = data.cars.find((c) => c.id === carId)
  const customer = data.customers.find((c) => c.id === car?.customerId)
  const [query, setQuery] = useState(car?.number ?? '')
  const [km, setKm] = useState(car ? String(car.km) : '')
  const [delivery, setDelivery] = useState(defaultDelivery)
  const [fuel, setFuel] = useState<FuelLevel>('½')
  const [complaints, setComplaints] = useState<string[]>(repeatOf?.complaints ?? [])
  const [other, setOther] = useState('')
  const [mechanicId, setMechanicId] = useState<string | undefined>(repeatOf?.mechanicId)
  const [photos, setPhotos] = useState<Job['photos']>([])
  const [advance, setAdvance] = useState('')
  const [advMode, setAdvMode] = useState<PayMode>('upi')
  const [notify, setNotify] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const fileRef = useRef<HTMLInputElement>(null)
  const slotRef = useRef<string>('Front')

  const needle = query.trim().toLowerCase().replace(/\s/g, '')
  const matches = useMemo(() => {
    if (!needle || car) return []
    return data.cars
      .map((c) => ({ car: c, cust: data.customers.find((x) => x.id === c.customerId) }))
      .filter(({ car: c, cust }) => [c.number, cust?.mobile, cust?.name, c.model].join(' ').toLowerCase().replace(/\s/g, '').includes(needle))
      .slice(0, 5)
  }, [needle, car, data.cars, data.customers])

  const pickCar = (id: string) => {
    const c = data.cars.find((x) => x.id === id)!
    setCarId(id)
    setQuery(c.number)
    setKm(String(c.km))
    setErrors({})
  }

  const today = dayKey()
  const mechanics = data.staff
    .filter((s) => s.active && s.role !== 'Manager')
    .map((s) => {
      const load = data.jobs.filter((j) => j.mechanicId === s.id && j.stage !== 'delivered' && j.stage !== 'ready').length
      const absent = data.attendance[today]?.[s.id] === 'a'
      return { value: s.id, label: s.name.split(' ')[0]!, sub: absent ? 'Absent today' : `${load} job${load === 1 ? '' : 's'} now` }
    })

  const toggleComplaint = (c: string) => setComplaints((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : [...xs, c]))

  const onPhoto = async (file?: File) => {
    if (!file) return
    try {
      const dataUrl = await fileToThumb(file)
      setPhotos((ps) => [...ps.filter((p) => p.label !== slotRef.current), { label: slotRef.current, dataUrl }])
    } catch {
      toast('Could not read that photo', 'error')
    }
  }

  const submit = () => {
    const e: Record<string, string> = {}
    if (!car || !customer) e.car = 'Pick a car, or add a new customer & car.'
    const kmN = parseAmount(km)
    if (!kmN) e.km = 'Enter the KM reading.'
    else if (car && kmN < car.km) e.km = `Last reading was ${num(car.km)} km.`
    const allComplaints = [...complaints, ...other.split(',').map((s) => s.trim()).filter(Boolean)]
    if (!allComplaints.length) e.complaints = 'Pick at least one problem.'
    setErrors(e)
    if (Object.keys(e).length) {
      toast('Please fill the highlighted fields', 'error')
      return
    }
    const job = createJob({
      customerId: customer!.id,
      carId: car!.id,
      kmIn: kmN,
      fuel,
      promisedAt: fromDateTimeInput(delivery),
      complaints: allComplaints,
      mechanicId,
      photos,
      advance: parseAmount(advance) > 0 ? { amount: parseAmount(advance), mode: advMode } : undefined,
    })
    if (repeatOf) {
      const { addLabour } = useAppStore.getState()
      repeatOf.labour.forEach((l) => addLabour(job.id, { ...l, done: false }))
    }
    if (notify) openWhatsApp(customer!.mobile, buildMessage(getAppData(), 'jobOpened', { customer, job }))
    toast(`${job.number} opened`)
    navigate(`/jobs/${job.id}`, { replace: true })
  }

  const bal = customer ? customerBalance(customer.id, data.jobs, data.payments) : undefined
  const lv = customer ? lastVisit(customer.id, data.jobs) : undefined

  return (
    <div className="screen screen--cta">
      <TopBar back="/jobs" title={repeatOf ? `Repeat ${repeatOf.number}` : 'New job card'} />

      <section className="section stack">
        <Field label="1 · Car number or mobile no." error={errors.car}>
          {(id) => (
            <Input
              id={id}
              value={query}
              invalid={!!errors.car}
              placeholder="MH 12 AB 1234 or 98220 45127"
              onChange={(e) => {
                setQuery(e.target.value)
                setCarId(undefined)
              }}
              autoComplete="off"
            />
          )}
        </Field>
        {matches.map(({ car: c, cust }) => (
          <button key={c.id} type="button" className="list-card" onClick={() => pickCar(c.id)}>
            <span className="ico ico--blue">
              <Icon name="car" />
            </span>
            <span className="flex-1">
              <span className="list-card__title">{carTitle(c)}</span>
              <span className="list-card__sub">
                {c.number} · {cust?.name}
              </span>
            </span>
            <Icon name="chevronRight" />
          </button>
        ))}
        {car && customer && (
          <div className="card card--green row" style={{ padding: 14 }}>
            <span className="ico ico--solid-green">
              <Icon name="check" stroke={2.6} />
            </span>
            <span className="flex-1">
              <span className="list-card__title" style={{ fontSize: 14 }}>
                {[car.model, car.variant].filter(Boolean).join(' ')} · {customer.name}
              </span>
              <span className="list-card__sub" style={{ color: 'var(--green-deep)' }}>
                {lv ? 'Old customer' : 'New customer'} · last km {num(car.km)} · {money(bal?.balance ?? 0)} due
              </span>
            </span>
            <Link to={`/cars/${car.id}`} style={{ fontSize: 13, fontWeight: 600, color: 'var(--green-deep)' }}>
              View
            </Link>
          </div>
        )}
        {!car && (
          <Link to="/customers/new?then=job" state={sheet} className="dashed-btn">
            Not found? + Add new customer & car
          </Link>
        )}
      </section>

      <section className="section grid-2">
        <TextField label="2 · KM reading *" inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value)} error={errors.km} placeholder="48,230" />
        <Field label="Promise delivery">{(id) => <Input id={id} type="datetime-local" value={delivery} onChange={(e) => setDelivery(e.target.value)} />}</Field>
      </section>

      <section className="section">
        <OptionGrid legend="Fuel level" cols={5} value={fuel} onChange={setFuel} options={FUELS.map((f) => ({ value: f, label: f }))} />
      </section>

      <section className="section stack">
        <ChipSelect
          soft
          legend={
            <>
              3 · What's the problem? <span className="field__hint">(tap all that apply)</span>
            </>
          }
          options={[...new Set([...COMPLAINTS, ...complaints])].map((c) => ({ value: c, label: c }))}
          selected={complaints}
          onToggle={toggleComplaint}
        />
        {errors.complaints && <span className="field__error">{errors.complaints}</span>}
        <TextField label="Other complaint" hint="(comma separated)" value={other} onChange={(e) => setOther(e.target.value)} placeholder="Type any other complaint…" />
      </section>

      <section className="section">
        {mechanics.length > 0 ? (
          <OptionGrid legend="4 · Give to mechanic" cols={2} className="opt opt--left" value={mechanicId} onChange={setMechanicId} options={mechanics} />
        ) : (
          <>
            <div className="field__label">4 · Give to mechanic</div>
            <Link to="/staff/new" state={sheet} className="dashed-btn">+ Add your mechanics first (optional)</Link>
          </>
        )}
      </section>

      <section className="section">
        <div className="field__label">Car photos at check-in</div>
        <div className="grid-4">
          {PHOTO_SLOTS.map((slot) => {
            const p = photos.find((x) => x.label === slot)
            return (
              <button
                key={slot}
                type="button"
                className="photo-tile"
                onClick={() => {
                  slotRef.current = slot
                  fileRef.current?.click()
                }}
              >
                {p ? (
                  <>
                    <img src={p.dataUrl} alt={`${slot} photo`} />
                    <span className="photo-tile__label">{slot}</span>
                  </>
                ) : (
                  <>
                    <Icon name="camera" />
                    {slot}
                  </>
                )}
              </button>
            )
          })}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            void onPhoto(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </section>

      <section className="section stack">
        <TextField label="Advance taken" hint="(optional)" inputMode="numeric" value={advance} onChange={(e) => setAdvance(e.target.value)} placeholder="₹0" />
        {parseAmount(advance) > 0 && (
          <Segmented small label="Advance paid by" value={advMode} onChange={setAdvMode} options={[{ value: 'cash', label: 'Cash' }, { value: 'upi', label: 'UPI' }, { value: 'card', label: 'Card' }]} />
        )}
        <Check checked={notify} onChange={setNotify}>
          Send job card on WhatsApp to customer
        </Check>
      </section>

      <div className="cta-bar">
        <button type="button" className="btn btn--primary" onClick={submit}>
          Open job card{notify ? ' · send WhatsApp' : ''}
        </button>
      </div>
    </div>
  )
}
