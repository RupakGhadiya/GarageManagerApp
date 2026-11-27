import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useCloseSheet } from '@/app/navigation'
import { Sheet } from '@/components/layout'
import { Check, OptionGrid, TextField, toast } from '@/components/ui'
import { money, parseAmount } from '@/lib/format'
import { useAppStore } from '@/store'
import { useJob } from '@/store/selectors'

export function AddWorkSheet() {
  const { id } = useParams()
  const job = useJob(id)
  const rates = useAppStore((s) => s.settings.savedLabourRates)
  const allStaff = useAppStore((s) => s.staff)
  const staff = allStaff.filter((x) => x.active)
  const { addLabour, saveLabourRate } = useAppStore.getState()
  const close = useCloseSheet(`/jobs/${id}`)

  const [name, setName] = useState('')
  const [mechanicId, setMechanicId] = useState<string | undefined>(job?.mechanicId)
  const [hours, setHours] = useState('')
  const [amount, setAmount] = useState('')
  const [done, setDone] = useState(false)
  const [saveRate, setSaveRate] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})

  if (!job) return null

  const submit = () => {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = 'Enter the work name.'
    if (parseAmount(amount) <= 0) e.amount = 'Enter the labour charge.'
    setErrors(e)
    if (Object.keys(e).length) return
    addLabour(job.id, { name: name.trim(), mechanicId, hours: parseAmount(hours) || undefined, amount: parseAmount(amount), done })
    if (saveRate) saveLabourRate(name, parseAmount(amount))
    toast('Work added')
    close()
  }

  return (
    <Sheet title="Add work & labour" sub={job.number} fallback={`/jobs/${job.id}`} onSubmit={submit}>
      {rates.length > 0 && (
      <div>
        <div className="field__label">
          Common work <span className="field__hint">· your saved rates</span>
        </div>
        <div className="wrap">
          {rates.map((r) => (
            <button
              key={r.name}
              type="button"
              className="chip"
              style={{ height: 'auto', minHeight: 40, padding: '0 12px' }}
              aria-pressed={r.name === name}
              onClick={() => {
                setName(r.name)
                setAmount(String(r.amount))
              }}
            >
              {r.name} · {money(r.amount)}
            </button>
          ))}
        </div>
      </div>
      )}
      <TextField label="Work name *" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} placeholder="e.g. AC gas refill" />
      {staff.length > 0 && <OptionGrid legend="Mechanic" cols={4} value={mechanicId} onChange={setMechanicId} options={staff.map((s) => ({ value: s.id, label: s.name.split(' ')[0] }))} />}
      <div className="grid-2">
        <TextField label="Time (hours)" inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} placeholder="1.5" />
        <TextField label="Labour charge *" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} error={errors.amount} placeholder="₹0" />
      </div>
      <Check checked={done} onChange={setDone}>Work already done</Check>
      <Check checked={saveRate} onChange={setSaveRate}>Save this rate for next time</Check>
      <button type="submit" className="btn btn--primary">Add to job card</button>
    </Sheet>
  )
}
