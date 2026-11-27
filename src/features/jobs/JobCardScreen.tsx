import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { afterNavigation, useSheetLinkState } from '@/app/navigation'
import { DeleteAction, TopBar, NotFound } from '@/components/layout'
import { Icon, Plate, Switch, Textarea, toast } from '@/components/ui'
import { billBreakup, jobAdvance } from '@/domain/billing'
import { JOB_STAGES } from '@/domain/types'
import { fmtDayTime } from '@/lib/date'
import { money, num, phone } from '@/lib/format'
import { useAppStore } from '@/store'
import { carTitle, staffName, useCar, useCustomer, useJob } from '@/store/selectors'

export function JobCardScreen() {
  const { id } = useParams()
  const job = useJob(id)
  const car = useCar(job?.carId)
  const customer = useCustomer(job?.customerId)
  const staff = useAppStore((s) => s.staff)
  const payments = useAppStore((s) => s.payments)
  const { setStage, updateJob, toggleLabourDone, removeLabour, removeJobPart } = useAppStore.getState()
  const sheet = useSheetLinkState()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const [newComplaint, setNewComplaint] = useState('')

  if (!job) return <NotFound back="/jobs" what="job card" />
  const b = billBreakup(job)
  const stageIdx = JOB_STAGES.findIndex((s) => s.id === job.stage)
  const advance = jobAdvance(job.id, payments)

  const addComplaint = () => {
    const c = newComplaint.trim()
    if (c && !job.complaints.includes(c)) updateJob(job.id, { complaints: [...job.complaints, c] })
    setNewComplaint('')
    setAdding(false)
  }

  return (
    <div className="screen screen--cta">
      <TopBar
        back="/jobs"
        center
        eyebrow="Job card"
        title={job.number}
        right={
          <Link to={`/whatsapp?kind=jobOpened&job=${job.id}`} state={sheet} className="icon-btn" aria-label="Share job card">
            <Icon name="share" />
          </Link>
        }
      />

      <section aria-label="Job status" className="section card" style={{ marginTop: 16, padding: '14px 12px' }}>
        <div className="grid-5" style={{ gap: 4 }}>
          {JOB_STAGES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={i === stageIdx}
              onClick={() => {
                setStage(job.id, s.id)
                toast(`Status: ${s.label}`)
              }}
              style={{ background: 'none', border: 'none', padding: '4px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minHeight: 44 }}
            >
              <span style={{ display: 'block', width: '100%', height: 6, borderRadius: 3, background: i < stageIdx ? 'var(--ink)' : i === stageIdx ? 'var(--accent)' : 'var(--line)' }} />
              <span style={{ fontSize: 11, fontWeight: i === stageIdx ? 700 : 500, color: i <= stageIdx ? 'var(--ink)' : 'var(--muted)' }}>{s.label}</span>
            </button>
          ))}
        </div>
        {stageIdx < 3 && (
          <div className="row-between" style={{ borderTop: '1px solid var(--line-3)', marginTop: 10, paddingTop: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: job.waitingParts ? 'var(--accent-deep)' : 'var(--ink-2)' }}>Waiting for parts</span>
            <Switch small label="Waiting for parts" checked={job.waitingParts} onChange={(v) => updateJob(job.id, { waitingParts: v })} />
          </div>
        )}
      </section>

      <section className="section section--tight card--dark">
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <Link to={`/cars/${car?.id}`} style={{ color: '#fff' }}>
            <div className="display" style={{ fontSize: 20, fontWeight: 700 }}>{carTitle(car)}</div>
            <div style={{ fontSize: 13, color: 'var(--dark-muted)', marginTop: 2 }}>
              {customer?.name} · {phone(customer?.mobile ?? '')}
            </div>
          </Link>
          <Plate variant="light">{car?.number}</Plate>
        </div>
        <div className="grid-3" style={{ marginTop: 16 }}>
          <div className="tile-dark">
            <div className="tile-dark__label">KM in</div>
            <div className="tile-dark__value">{num(job.kmIn)}</div>
          </div>
          <div className="tile-dark">
            <div className="tile-dark__label">Fuel</div>
            <div className="tile-dark__value">{job.fuel === 'F' ? 'Full' : job.fuel === 'E' ? 'Empty' : job.fuel + ' tank'}</div>
          </div>
          <div className="tile-dark">
            <div className="tile-dark__label">Delivery</div>
            <div className="tile-dark__value" style={{ fontSize: 13 }}>{job.promisedAt ? fmtDayTime(job.promisedAt) : '—'}</div>
          </div>
        </div>
        <div style={{ fontSize: 12, color: 'var(--dark-muted)', marginTop: 12 }}>Mechanic: {staffName(staff, job.mechanicId)}</div>
      </section>

      {job.photos.length > 0 && (
        <section className="section">
          <div className="grid-4">
            {job.photos.map((p) => (
              <div key={p.label} className="photo-tile" style={{ borderStyle: 'solid' }}>
                <img src={p.dataUrl} alt={`${p.label} photo`} />
                <span className="photo-tile__label">{p.label}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <h2 className="h2" style={{ marginBottom: 10 }}>Customer complaints</h2>
        <div className="wrap">
          {job.complaints.map((c) => (
            <span key={c} className="chip chip--static">
              {c}
              <button type="button" className="chip__x" aria-label={`Remove ${c}`} onClick={() => updateJob(job.id, { complaints: job.complaints.filter((x) => x !== c) })}>
                ×
              </button>
            </span>
          ))}
          {adding ? (
            <form
              className="row"
              style={{ gap: 6 }}
              onSubmit={(e) => {
                e.preventDefault()
                addComplaint()
              }}
            >
              <input className="input" style={{ height: 40, width: 170 }} autoFocus value={newComplaint} onChange={(e) => setNewComplaint(e.target.value)} placeholder="Complaint" aria-label="New complaint" onBlur={addComplaint} />
            </form>
          ) : (
            <button type="button" className="chip chip--static chip--dashed" onClick={() => setAdding(true)}>
              + Add
            </button>
          )}
        </div>
      </section>

      <section className="section card">
        <div className="row-between" style={{ alignItems: 'baseline' }}>
          <h2 className="h2">Work done · Labour</h2>
          <Link to={`/jobs/${job.id}/work`} state={sheet} style={{ fontSize: 13, fontWeight: 600, padding: '8px 0' }}>
            + Add work
          </Link>
        </div>
        <div style={{ marginTop: 6 }}>
          {job.labour.length === 0 && <p className="muted" style={{ fontSize: 13 }}>No work added yet.</p>}
          {job.labour.map((l) => (
            <div key={l.id} className="line-row">
              <button
                type="button"
                aria-label={l.done ? `Mark ${l.name} as pending` : `Mark ${l.name} as done`}
                aria-pressed={l.done}
                onClick={() => toggleLabourDone(job.id, l.id)}
                style={{ width: 24, height: 24, borderRadius: 8, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, background: l.done ? 'var(--green)' : '#fff', border: l.done ? 'none' : '2px solid var(--line-4)', color: '#fff' }}
              >
                {l.done && <Icon name="check" size={14} stroke={3} />}
              </button>
              <span className="flex-1">
                <span className="line-row__title">{l.name}</span>
                <span className="line-row__sub">
                  {staffName(staff, l.mechanicId)} · {l.done ? (l.hours ? `${l.hours} hr${l.hours === 1 ? '' : 's'}` : 'done') : 'pending'}
                </span>
              </span>
              <span className="line-row__amt">{money(l.amount)}</span>
              <button type="button" className="chip__x" aria-label={`Remove ${l.name}`} onClick={() => removeLabour(job.id, l.id)}>
                <Icon name="trash" size={16} />
              </button>
            </div>
          ))}
        </div>
        <div className="total-row">
          <span className="muted">Labour total</span>
          <strong>{money(b.labour)}</strong>
        </div>
      </section>

      <section className="section card">
        <div className="row-between" style={{ alignItems: 'baseline' }}>
          <h2 className="h2">Spare parts used</h2>
          <Link to={`/jobs/${job.id}/part`} state={sheet} style={{ fontSize: 13, fontWeight: 600, padding: '8px 0' }}>
            + From store
          </Link>
        </div>
        <div style={{ marginTop: 6 }}>
          {job.parts.length === 0 && <p className="muted" style={{ fontSize: 13 }}>No parts added yet.</p>}
          {job.parts.map((p) => (
            <div key={p.id} className="line-row">
              <span className="flex-1">
                <span className="line-row__title">{p.name}</span>
                <span className="line-row__sub">
                  {p.qty} {p.unit === 'Piece' || p.unit === 'Set' ? '×' : p.unit + ' ×'} {money(p.rate)}
                  {!p.partId && ' · bought outside'}
                </span>
              </span>
              <span className="line-row__amt">{money(p.qty * p.rate)}</span>
              <button type="button" className="chip__x" aria-label={`Remove ${p.name}`} onClick={() => { removeJobPart(job.id, p.id); if (p.partId) toast('Part returned to stock') }}>
                <Icon name="trash" size={16} />
              </button>
            </div>
          ))}
        </div>
        <div className="total-row">
          <span className="muted">Parts total</span>
          <strong>{money(b.parts)}</strong>
        </div>
      </section>

      <section className="section">
        <NotesField key={job.id} initial={job.notes} onSave={(notes) => updateJob(job.id, { notes })} />
      </section>

      <section className="section danger-zone">
        <DeleteAction
          label="Delete job card"
          title={`Delete ${job.number}?`}
          onDelete={() => {
            navigate('/jobs', { replace: true })
            afterNavigation(() => useAppStore.getState().deleteJob(job.id))
            toast(`${job.number} deleted`)
          }}
        >
          {job.number}
          {job.invoice ? ` and its bill ${job.invoice.number}` : ''} will be deleted
          {advance || payments.some((p) => p.jobId === job.id) ? ', with every payment taken on it (removed from accounts)' : ''}.
          {job.stage !== 'delivered' && job.parts.some((p) => p.partId) ? ' Store parts on it go back to stock.' : ''}
        </DeleteAction>
      </section>

      <div className="cta-bar">
        <div className="card row-between" style={{ padding: '12px 16px' }}>
          <div>
            <div className="eyebrow">Estimated total{advance ? ` · advance ${money(advance)}` : ''}</div>
            <div className="display" style={{ fontSize: 22, fontWeight: 700 }}>
              {money(b.subtotal)} {job.gst && <span style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'var(--font-body)', fontWeight: 600 }}>+ GST</span>}
            </div>
          </div>
          <Link to={`/jobs/${job.id}/bill`} className="btn btn--primary btn--auto" style={{ height: 50 }}>
            Make bill <Icon name="chevronRight" />
          </Link>
        </div>
      </div>
    </div>
  )
}

function NotesField({ initial, onSave }: { initial: string; onSave: (v: string) => void }) {
  const [notes, setNotes] = useState(initial)
  return (
    <>
      <label htmlFor="jc-notes" className="field__label">Mechanic notes</label>
      <Textarea id="jc-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== initial && onSave(notes)} placeholder="Anything to tell the customer…" />
    </>
  )
}
