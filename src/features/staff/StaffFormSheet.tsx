import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useCloseSheet } from '@/app/navigation'
import { Sheet, dismissTopSheet } from '@/components/layout'
import { ChipSelect, Field, Icon, Input, Segmented, Select, Switch, TextField, toast } from '@/components/ui'
import type { Staff, StaffRole } from '@/domain/types'
import { dayKey, fromDateInput, toDateInput } from '@/lib/date'
import { fileToThumb } from '@/lib/files'
import { parseAmount } from '@/lib/format'
import { useAppStore } from '@/store'
import { useStaffMember } from '@/store/selectors'

const ROLES: StaffRole[] = ['Head mechanic', 'Mechanic', 'Helper', 'Electrician', 'Denter', 'Painter', 'Manager']

/** /staff/new or /staff/:id/edit */
export function StaffFormSheet() {
  const { id } = useParams()
  const existing = useStaffMember(id)
  const { addStaff, updateStaff } = useAppStore.getState()
  const navigate = useNavigate()
  const fallback = existing ? `/staff/${existing.id}` : '/staff'
  const close = useCloseSheet(fallback)
  const fileRef = useRef<HTMLInputElement>(null)
  const [f, setF] = useState({
    name: existing?.name ?? '',
    mobile: existing?.mobile ?? '',
    role: existing?.role ?? ('Mechanic' as StaffRole),
    salaryType: existing?.salaryType ?? ('monthly' as Staff['salaryType']),
    salary: existing ? String(existing.salary) : '',
    joinedAt: existing ? toDateInput(existing.joinedAt) : dayKey(),
    weeklyOff: existing?.weeklyOff ?? ('Sunday' as Staff['weeklyOff']),
    pin: existing?.pin ?? '',
    photo: existing?.photo,
    active: existing?.active ?? true,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))
  const m = f.salaryType === 'monthly'

  const submit = () => {
    const e: Record<string, string> = {}
    if (!f.name.trim()) e.name = 'Enter the name.'
    if (f.mobile.replace(/\D/g, '').length < 10) e.mobile = 'Enter a 10-digit mobile.'
    if (parseAmount(f.salary) <= 0) e.salary = 'Required'
    if (f.pin && !/^\d{4}$/.test(f.pin)) e.pin = '4 digits'
    setErrors(e)
    if (Object.keys(e).length) return
    const input = { ...f, name: f.name.trim(), mobile: f.mobile.replace(/\D/g, '').slice(-10), salary: parseAmount(f.salary), joinedAt: fromDateInput(f.joinedAt) ?? new Date().toISOString(), pin: f.pin || undefined }
    if (existing) {
      updateStaff(existing.id, input)
      toast('Employee updated')
      close()
    } else {
      const s = addStaff(input)
      toast(`${s.name} added`)
      dismissTopSheet(() => navigate(`/staff/${s.id}`, { replace: true }))
    }
  }

  return (
    <Sheet title={existing ? 'Edit employee' : 'New employee'} fallback={fallback} onSubmit={submit}>
      <div className="grid-2">
        <TextField label="Full name *" value={f.name} onChange={(e) => set('name', e.target.value)} error={errors.name} placeholder="Name" autoFocus />
        <TextField label="Mobile *" type="tel" value={f.mobile} onChange={(e) => set('mobile', e.target.value)} error={errors.mobile} placeholder="97663 20418" />
      </div>
      <ChipSelect legend="Work" options={ROLES.map((r) => ({ value: r, label: r }))} selected={[f.role]} onToggle={(r) => set('role', r)} />
      <Segmented small label="Salary type" value={f.salaryType} onChange={(v) => set('salaryType', v)} options={[{ value: 'monthly', label: 'Monthly salary' }, { value: 'daily', label: 'Daily wage' }]} />
      <div className="grid-2">
        <TextField label={m ? 'Salary per month *' : 'Wage per day *'} inputMode="numeric" value={f.salary} onChange={(e) => set('salary', e.target.value)} error={errors.salary} placeholder={m ? '₹16,000' : '₹650'} />
        <Field label="Joining date">{(fid) => <Input id={fid} type="date" value={f.joinedAt} onChange={(e) => set('joinedAt', e.target.value)} />}</Field>
        <Field label="Weekly off">
          {(fid) => (
            <Select id={fid} value={f.weeklyOff} onChange={(e) => set('weeklyOff', e.target.value as Staff['weeklyOff'])}>
              {['Sunday', 'Monday', 'Tuesday', 'None'].map((d) => <option key={d}>{d}</option>)}
            </Select>
          )}
        </Field>
        <TextField label="App login PIN" inputMode="numeric" maxLength={4} value={f.pin} onChange={(e) => set('pin', e.target.value.replace(/\D/g, ''))} error={errors.pin} placeholder="4 digits" />
      </div>
      <button type="button" className="dashed-btn" onClick={() => fileRef.current?.click()}>
        {f.photo ? <img src={f.photo} alt="" style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }} /> : <Icon name="camera" />}
        {f.photo ? 'Change photo' : '+ Photo & ID proof (Aadhaar / licence)'}
      </button>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={async (e) => { const file = e.target.files?.[0]; if (file) set('photo', await fileToThumb(file, 360)) }} />
      <div className="note note--blue">With a PIN, the employee can open job cards given to them, but can't see accounts.</div>
      {existing && (
        <div className="row-between">
          <span style={{ fontSize: 14, fontWeight: 600 }}>Still working here</span>
          <Switch label="Active" checked={f.active} onChange={(v) => set('active', v)} />
        </div>
      )}
      <button type="submit" className="btn btn--primary">{existing ? 'Save changes' : 'Save employee'}</button>
    </Sheet>
  )
}
