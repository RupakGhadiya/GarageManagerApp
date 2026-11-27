import { useRef, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useCloseSheet } from '@/app/navigation'
import { ConfirmSheet, Sheet } from '@/components/layout'
import { Check, Field, Icon, Input, OptionGrid, TextField, toast } from '@/components/ui'
import type { LedgerEntry, MoneyChannel } from '@/domain/types'
import { dayKey, fromDateInput, toDateInput } from '@/lib/date'
import { fileToThumb } from '@/lib/files'
import { money, parseAmount } from '@/lib/format'
import { useAppStore } from '@/store'

const EXPENSE_CATS = ['Tea & snacks', 'Electricity', 'Rent', 'Tools', 'Fuel / travel', 'Other']
const INCOME_CATS = ['Scrap sale', 'Towing', 'Car wash', 'Insurance claim', 'Commission', 'Other']

/** /accounts/entry/new?kind=expense|income or /accounts/entry/:id */
export function EntrySheet() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const existing = useAppStore((s) => s.entries.find((e) => e.id === id))
  const { addEntry, updateEntry, deleteEntry } = useAppStore.getState()
  const close = useCloseSheet('/accounts')
  const [kind, setKind] = useState<LedgerEntry['kind']>(existing?.kind ?? (params.get('kind') === 'income' ? 'income' : 'expense'))
  const cats = kind === 'expense' ? EXPENSE_CATS : INCOME_CATS
  const [category, setCategory] = useState(existing?.category ?? cats[0]!)
  const [amount, setAmount] = useState(existing ? String(existing.amount) : '')
  const [channel, setChannel] = useState<MoneyChannel>(existing?.channel ?? 'cash')
  const [date, setDate] = useState(existing ? toDateInput(existing.date) : dayKey())
  const [note, setNote] = useState(existing?.note ?? '')
  const [repeat, setRepeat] = useState(existing?.repeatMonthly ?? false)
  const [photo, setPhoto] = useState(existing?.photo)
  const [confirm, setConfirm] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const exp = kind === 'expense'
  const color = exp ? 'var(--red)' : 'var(--green)'

  const save = () => {
    const amt = parseAmount(amount)
    if (amt <= 0) return toast('Enter the amount', 'error')
    // Keep the time of day for today's entries so the day book stays in order.
    const when = date === dayKey() ? new Date().toISOString() : fromDateInput(date)!
    const input = { kind, amount: amt, category, channel, note: note.trim(), date: existing && toDateInput(existing.date) === date ? existing.date : when, repeatMonthly: repeat, photo }
    if (existing) updateEntry(existing.id, input)
    else addEntry(input)
    toast(`${exp ? 'Expense' : 'Income'} of ${money(amt)} saved`)
    close()
  }

  const tab = (active: boolean, c: string, bg: string) => ({
    height: 48, borderRadius: 14, fontSize: 15, fontWeight: 700,
    background: active ? bg : '#fff', color: active ? c : 'var(--muted)', border: active ? `2px solid ${c}` : '1px solid var(--line-2)',
  })

  return (
    <Sheet title={existing ? 'Edit entry' : 'New entry'} fallback="/accounts" onSubmit={save}>
      <div role="tablist" aria-label="Entry type" className="grid-2">
        <button type="button" role="tab" aria-selected={exp} style={tab(exp, 'var(--red)', 'var(--red-bg)')} onClick={() => { setKind('expense'); setCategory(EXPENSE_CATS[0]!) }}>− Expense</button>
        <button type="button" role="tab" aria-selected={!exp} style={tab(!exp, 'var(--green)', 'var(--green-bg)')} onClick={() => { setKind('income'); setCategory(INCOME_CATS[0]!) }}>+ Income</button>
      </div>
      <div className="field">
        <label htmlFor="e-amt" className="field__label">Amount *</label>
        <input id="e-amt" className="input input--big" style={{ borderColor: color, color }} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="₹0" autoFocus />
      </div>
      <OptionGrid legend="Category" cols={3} value={category} onChange={setCategory} options={[...new Set([...cats, category])].map((c) => ({ value: c, label: c }))} />
      <div className="grid-2">
        <OptionGrid legend={exp ? 'Paid by' : 'Received as'} cols={2} value={channel} onChange={setChannel} options={[{ value: 'cash', label: 'Cash' }, { value: 'online', label: 'Online' }]} />
        <Field label="Date">{(fid) => <Input id={fid} type="date" value={date} max={dayKey()} onChange={(e) => setDate(e.target.value)} />}</Field>
      </div>
      <TextField label="Note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={exp ? 'e.g. MSEB bill, Nov' : 'e.g. Old battery scrap'} />
      <div className="row-between">
        <button type="button" className="btn btn--outline btn--sm" onClick={() => fileRef.current?.click()}>
          {photo ? <img src={photo} alt="Bill" style={{ width: 24, height: 24, borderRadius: 4, objectFit: 'cover' }} /> : <Icon name="camera" size={16} />}
          {photo ? 'Change photo' : '+ Bill photo'}
        </button>
        <Check checked={repeat} onChange={setRepeat}>Repeat monthly</Check>
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPhoto(await fileToThumb(f, 900)) }} />
      <button type="submit" className="btn" style={{ background: color, color: '#fff' }}>{exp ? 'Save expense' : 'Save income'}</button>
      {existing && <button type="button" className="link-btn" style={{ color: 'var(--red)' }} onClick={() => setConfirm(true)}>Delete this entry</button>}
      {confirm && existing && (
        <ConfirmSheet title="Delete entry?" confirmLabel="Delete" danger onClose={() => setConfirm(false)} onConfirm={() => { deleteEntry(existing.id); toast('Entry deleted'); close() }}>
          {existing.category} · {money(existing.amount)} will be removed from the day book and P&L.
        </ConfirmSheet>
      )}
    </Sheet>
  )
}
