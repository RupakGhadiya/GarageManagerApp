import { useMemo, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { useCloseSheet } from '@/app/navigation'
import { Sheet } from '@/components/layout'
import { QtyStepper, SearchInput, Select, TextField, toast } from '@/components/ui'
import { isLow } from '@/domain/stock'
import { money, parseAmount } from '@/lib/format'
import { useAppStore } from '@/store'
import { useCar, useJob } from '@/store/selectors'

const UNITS = ['Piece', 'Set', 'Litre', 'Kg', 'g']

export function AddJobPartSheet() {
  const { id } = useParams()
  const job = useJob(id)
  const car = useCar(job?.carId)
  const parts = useAppStore((s) => s.parts)
  const addJobPart = useAppStore((s) => s.addJobPart)
  const close = useCloseSheet(`/jobs/${id}`)

  const [q, setQ] = useState(car?.model ?? '')
  const [pick, setPick] = useState<string | undefined>()
  const [qty, setQty] = useState(1)
  const [outside, setOutside] = useState(false)
  const [oName, setOName] = useState('')
  const [oUnit, setOUnit] = useState('Piece')
  const [oQty, setOQty] = useState('1')
  const [oRate, setORate] = useState('')

  const list = useMemo(() => {
    const n = q.trim().toLowerCase()
    const hits = parts.filter((p) => !n || [p.name, p.code, p.fits].join(' ').toLowerCase().includes(n))
    return hits.length ? hits : parts
  }, [q, parts])

  if (!job) return <Navigate to="/jobs" replace />
  const sel = parts.find((p) => p.id === pick)
  const step = sel && (sel.unit === 'Litre' || sel.unit === 'Kg') ? 0.5 : 1
  const over = sel ? qty > sel.qty : false

  const submit = () => {
    if (outside) {
      if (!oName.trim() || parseAmount(oRate) <= 0 || parseAmount(oQty) <= 0) {
        toast('Enter part name, quantity and rate', 'error')
        return
      }
      addJobPart(job.id, { name: oName.trim(), unit: oUnit, qty: parseAmount(oQty), rate: parseAmount(oRate) })
      toast('Outside part added')
      close()
      return
    }
    if (!sel) {
      toast('Pick a part from the list', 'error')
      return
    }
    if (over) {
      toast(`Only ${sel.qty} in stock`, 'error')
      return
    }
    addJobPart(job.id, { partId: sel.id, name: sel.name, unit: sel.unit, qty, rate: sel.sell })
    toast(`${sel.name} added · stock ${sel.qty} → ${+(sel.qty - qty).toFixed(2)}`)
    close()
  }

  return (
    <Sheet title={outside ? 'Bought-outside part' : 'Add part from store'} sub={job.number} fallback={`/jobs/${job.id}`} onSubmit={submit}>
      {outside ? (
        <>
          <TextField label="Part name *" value={oName} onChange={(e) => setOName(e.target.value)} placeholder="e.g. Front shock absorber" autoFocus />
          <div className="grid-3">
            <TextField label="Qty *" inputMode="decimal" value={oQty} onChange={(e) => setOQty(e.target.value)} />
            <div className="field">
              <label className="field__label" htmlFor="o-unit">Unit</label>
              <Select id="o-unit" value={oUnit} onChange={(e) => setOUnit(e.target.value)}>
                {UNITS.map((u) => <option key={u}>{u}</option>)}
              </Select>
            </div>
            <TextField label="Rate *" inputMode="decimal" value={oRate} onChange={(e) => setORate(e.target.value)} placeholder="₹0" />
          </div>
          <div className="row-between" style={{ fontSize: 14 }}>
            <span className="muted">Amount on bill</span>
            <strong className="display" style={{ fontSize: 22 }}>{money(parseAmount(oQty) * parseAmount(oRate))}</strong>
          </div>
          <button type="submit" className="btn btn--primary">Add to job card</button>
          <button type="button" className="link-btn" onClick={() => setOutside(false)}>Pick from store instead</button>
        </>
      ) : (
        <>
          <SearchInput label="Search parts" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Part name, number or car" />
          <div className="card card--flush" style={{ maxHeight: 280, overflowY: 'auto' }}>
            {list.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={p.id === pick}
                onClick={() => {
                  setPick(p.id)
                  setQty(Math.min(1, p.qty) || 1)
                }}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', border: 'none', borderBottom: '1px solid var(--line-3)', textAlign: 'left', width: '100%', minHeight: 56, background: p.id === pick ? 'var(--accent-soft)' : '#fff' }}
              >
                <span className="flex-1">
                  <span className="line-row__title">{p.name}</span>
                  <span style={{ display: 'block', fontSize: 12, marginTop: 2, fontWeight: 600, color: isLow(p) || p.qty <= 0 ? 'var(--red)' : 'var(--green)' }}>
                    {p.qty <= 0 ? 'Out of stock' : `${p.qty} in stock${isLow(p) ? ' · low' : ''}`}
                  </span>
                </span>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{money(p.sell)}</span>
              </button>
            ))}
          </div>
          {sel && (
            <div className="row-between">
              <div>
                <div className="field__label" style={{ marginBottom: 0 }}>Quantity</div>
                <div className="eyebrow">{sel.name}</div>
              </div>
              <QtyStepper value={qty} onChange={setQty} min={step} step={step} />
            </div>
          )}
          {over && <div className="note note--red">Only {sel?.qty} in stock. Stock in first, or add as bought-outside.</div>}
          <div className="row-between" style={{ fontSize: 14 }}>
            <span className="muted">Amount on bill</span>
            <strong className="display" style={{ fontSize: 22 }}>{money(sel ? sel.sell * qty : 0)}</strong>
          </div>
          <button type="submit" className="btn btn--primary" disabled={!sel || over}>Add to job card · stock reduces</button>
          <button type="button" className="link-btn" onClick={() => setOutside(true)}>Part not in store? Add bought-outside part</button>
        </>
      )}
    </Sheet>
  )
}
