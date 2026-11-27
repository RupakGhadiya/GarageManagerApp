import { Link, useNavigate } from 'react-router-dom'
import { Sheet, dismissTopSheet } from '@/components/layout'
import { Empty, Icon, Plate } from '@/components/ui'
import { isOpenJob } from '@/domain/billing'
import { useAppData } from '@/store'
import { carTitle } from '@/store/selectors'

/** Pick an open job to make an estimate for. */
export function JobPickerSheet() {
  const data = useAppData()
  const navigate = useNavigate()
  const open = data.jobs.filter(isOpenJob).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return (
    <Sheet title="Make an estimate" sub="Pick the car's job card" fallback="/">
      <div className="stack">
        {open.length === 0 && <Empty title="No open job cards">Open a job card first, then add work and parts.</Empty>}
        {open.map((j) => {
          const car = data.cars.find((c) => c.id === j.carId)
          const cust = data.customers.find((c) => c.id === j.customerId)
          return (
            <button key={j.id} type="button" className="list-card" onClick={() => dismissTopSheet(() => navigate(`/jobs/${j.id}/bill?doc=est`, { replace: true }))}>
              <span className="ico ico--blue"><Icon name="car" /></span>
              <span className="flex-1">
                <span className="list-card__title">{carTitle(car)}</span>
                <span className="row" style={{ gap: 8, marginTop: 4, fontSize: 12, color: 'var(--muted)' }}>
                  <Plate>{car?.number}</Plate>
                  {j.number} · {cust?.name}
                </span>
              </span>
              <Icon name="chevronRight" />
            </button>
          )
        })}
      </div>
      <Link to="/jobs/new" replace className="btn btn--primary">+ New job card</Link>
    </Sheet>
  )
}
