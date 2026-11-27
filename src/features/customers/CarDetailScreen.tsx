import { Link, useNavigate, useParams } from 'react-router-dom'
import { afterNavigation, useSheetLinkState } from '@/app/navigation'
import { DeleteAction, TopBar, NotFound } from '@/components/layout'
import { Avatar, Badge, Icon, Plate, toast } from '@/components/ui'
import { jobChip, jobTotal } from '@/domain/billing'
import { carImpact, describeImpact } from '@/domain/deletions'
import { addDays, diffDays, fmtDate } from '@/lib/date'
import { money, num, phone } from '@/lib/format'
import { openWhatsApp } from '@/lib/whatsapp'
import { getAppData, useAppStore } from '@/store'
import { carTitle, useCar, useCustomer, useSettings } from '@/store/selectors'

export function CarDetailScreen() {
  const { id } = useParams()
  const car = useCar(id)
  const customer = useCustomer(car?.customerId)
  const allJobs = useAppStore((s) => s.jobs)
  const settings = useSettings()
  const sheet = useSheetLinkState()
  const navigate = useNavigate()
  const deleteCar = useAppStore((s) => s.deleteCar)
  if (!car) return <NotFound back="/customers" what="car" />

  const jobs = allJobs.filter((j) => j.carId === car.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const spent = jobs.filter((j) => j.invoice).reduce((s, j) => s + jobTotal(j), 0)
  const last = jobs[0]
  const nextSvc = last ? { km: last.kmIn + 10000, date: addDays(new Date(last.createdAt), 182).toISOString() } : undefined

  const remind = (label: string, date: string) =>
    openWhatsApp(
      customer?.mobile,
      `Namaste ${customer?.name.split(' ')[0] ?? ''} ji,\n${label} for your ${car.model} (${car.number}) ${diffDays(date) < 0 ? 'expired' : 'expires'} on ${fmtDate(date)}. Please renew it on time.\n– ${settings.garageName}`,
    )

  const dueRows = [
    { label: 'PUC certificate', date: car.pucExpiry },
    { label: 'Insurance', date: car.insuranceExpiry },
  ]

  return (
    <div className="screen screen--cta">
      <TopBar
        back={`/customers/${car.customerId}`}
        title="Car details"
        right={
          <Link to={`/cars/${car.id}/edit`} state={sheet} className="btn btn--outline btn--sm">
            Edit
          </Link>
        }
      />
      <section className="section card">
        <Plate variant="xl">{car.number}</Plate>
        <h1 className="display" style={{ fontSize: 24, fontWeight: 700, marginTop: 12 }}>{carTitle(car)}</h1>
        <div className="eyebrow">{[car.year, car.fuel, car.colour].filter(Boolean).join(' · ')}</div>
        {customer && (
          <Link to={`/customers/${customer.id}`} className="row" style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--line-3)', color: 'var(--ink)' }}>
            <Avatar name={customer.name} size="sm" />
            <span className="flex-1">
              <span className="line-row__title">{customer.name}</span>
              <span className="line-row__sub">Owner · {phone(customer.mobile)}</span>
            </span>
            <Icon name="chevronRight" />
          </Link>
        )}
      </section>

      <section aria-label="Car summary" className="section section--tight grid-3">
        {(
          [
            ['KM now', num(car.km)],
            ['Visits', String(jobs.length)],
            ['Total spent', money(spent)],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="card" style={{ padding: 12 }}>
            <div className="eyebrow">{k}</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginTop: 2 }}>{v}</div>
          </div>
        ))}
      </section>

      <section aria-label="Reminders" className="section">
        <h2 className="h2" style={{ marginBottom: 10 }}>Due dates</h2>
        <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
          {dueRows.map(({ label, date }) => {
            const d = date ? diffDays(date) : undefined
            const soon = d !== undefined && d <= 30
            return (
              <div key={label} className="line-row">
                <span className={'ico ico--sm ' + (soon ? 'ico--red' : 'ico--green')}>
                  <Icon name={soon ? 'warn' : 'check'} size={18} />
                </span>
                <span className="flex-1">
                  <span className="line-row__title">{label}</span>
                  <span className="line-row__sub">{date ? `${d! < 0 ? 'Expired' : 'Expires'} ${fmtDate(date)} · ${d! < 0 ? `${-d!} days ago` : `in ${d} days`}` : 'Not added'}</span>
                </span>
                {date && soon && (
                  <button type="button" className="btn btn--outline btn--sm" onClick={() => remind(label, date)}>
                    Remind
                  </button>
                )}
              </div>
            )
          })}
          {nextSvc && (
            <div className="line-row">
              <span className="ico ico--sm ico--blue">
                <Icon name="wrench" size={18} />
              </span>
              <span className="flex-1">
                <span className="line-row__title">Next service</span>
                <span className="line-row__sub">
                  At {num(nextSvc.km)} km or {fmtDate(nextSvc.date)}
                </span>
              </span>
            </div>
          )}
        </div>
      </section>

      <section aria-label="Car info" className="section">
        <h2 className="h2" style={{ marginBottom: 10 }}>Car info</h2>
        <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
          <dl className="dl">
            <dt>Chassis no.</dt>
            <dd>{car.chassisNo || '—'}</dd>
            <dt>Engine no.</dt>
            <dd>{car.engineNo || '—'}</dd>
            <dt>Engine oil grade</dt>
            <dd>{car.oilGrade || '—'}</dd>
            <dt>Tyre size</dt>
            <dd>{car.tyreSize || '—'}</dd>
          </dl>
        </div>
      </section>

      <section aria-label="Service history" className="section">
        <div className="row-between" style={{ marginBottom: 10 }}>
          <h2 className="h2">Service history</h2>
          <span className="eyebrow">KM at each visit</span>
        </div>
        <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
          {jobs.length === 0 && <p className="muted" style={{ fontSize: 13 }}>No visits yet.</p>}
          {jobs.map((j) => {
            const chip = jobChip(j)
            const done = chip === 'done'
            return (
              <Link key={j.id} to={done ? `/jobs/${j.id}/record` : `/jobs/${j.id}`} state={done ? sheet : undefined} className="line-row">
                <span className={'ico ico--sm ' + (done ? 'ico--grey' : 'ico--orange')}>
                  <Icon name="wrench" size={18} />
                </span>
                <span className="flex-1">
                  <span className="line-row__title">{j.labour[0]?.name ?? j.complaints.join(', ')}</span>
                  <span className="line-row__sub">
                    {fmtDate(j.createdAt)} · {num(j.kmIn)} km
                  </span>
                </span>
                {done ? <strong style={{ fontSize: 14 }}>{money(jobTotal(j))}</strong> : <Badge tone="work">Open</Badge>}
              </Link>
            )
          })}
        </div>
      </section>

      <section className="section danger-zone">
        <DeleteAction
          label="Delete car"
          title={`Delete ${car.number}?`}
          onDelete={() => {
            navigate(`/customers/${car.customerId}`, { replace: true })
            afterNavigation(() => deleteCar(car.id))
            toast(`${car.number} deleted`)
          }}
        >
          {(() => {
            const what = describeImpact(carImpact(getAppData(), car.id), money, false)
            return what ? `This also deletes ${what} for this car. The customer stays.` : 'The customer stays; nothing else is linked to this car.'
          })()}
        </DeleteAction>
      </section>

      <div className="cta-bar">
        <Link to={`/jobs/new?car=${car.id}`} className="btn btn--primary">
          New job card for this car
        </Link>
      </div>
    </div>
  )
}
