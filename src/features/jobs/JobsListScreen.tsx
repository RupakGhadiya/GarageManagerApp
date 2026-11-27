import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/layout'
import { Empty, FilterTabs, Icon, Plate, SearchInput, StatusBadge } from '@/components/ui'
import { jobChip, jobTotal, type JobChip } from '@/domain/billing'
import { dayKey, fmtDayMonth, fmtDayTime, fmtTime, isSameDay } from '@/lib/date'
import { money } from '@/lib/format'
import { useAppData } from '@/store'
import { carTitle, staffName } from '@/store/selectors'

type Tab = 'open' | JobChip

export function JobsListScreen() {
  const data = useAppData()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'open'
  const setTab = (t: Tab) => setParams(t === 'open' ? {} : { tab: t }, { replace: true })
  const [q, setQ] = useState('')

  const rows = data.jobs
    .map((j) => ({
      job: j,
      chip: jobChip(j),
      car: data.cars.find((c) => c.id === j.carId),
      cust: data.customers.find((c) => c.id === j.customerId),
    }))
    .sort((a, b) => b.job.createdAt.localeCompare(a.job.createdAt))

  const count = (t: Tab) => rows.filter((r) => (t === 'open' ? r.chip !== 'done' : r.chip === t)).length
  const needle = q.trim().toLowerCase().replace(/\s/g, '')
  const shown = rows.filter((r) => {
    if (tab === 'open' ? r.chip === 'done' : r.chip !== tab) return false
    if (!needle) return true
    const hay = [r.job.number, r.car?.number, r.cust?.name, r.cust?.mobile, r.car?.model].join(' ').toLowerCase().replace(/\s/g, '')
    return hay.includes(needle)
  })
  const deliveredToday = rows.filter((r) => r.job.deliveredAt && isSameDay(r.job.deliveredAt, new Date())).length

  const when = (r: (typeof rows)[number]) => {
    const j = r.job
    if (r.chip === 'done') return 'Delivered ' + (j.deliveredAt ? (dayKey(j.deliveredAt) === dayKey() ? fmtTime(j.deliveredAt) : fmtDayMonth(j.deliveredAt)) : '')
    if (r.chip === 'ready') return 'Ready to deliver'
    if (r.chip === 'wait') return 'Waiting for parts'
    return j.promisedAt ? 'Due ' + fmtDayTime(j.promisedAt) : 'Opened ' + fmtDayMonth(j.createdAt)
  }

  return (
    <div className="screen screen--nav">
      <PageHeader
        title="Job cards"
        sub={`${count('open')} open · ${deliveredToday} delivered today`}
        right={
          <Link to="/jobs/new" className="icon-btn icon-btn--lg icon-btn--accent" aria-label="New job card">
            <Icon name="plus" size={24} stroke={2.2} />
          </Link>
        }
      />
      <div className="section" style={{ marginTop: 16 }}>
        <SearchInput label="Search job cards" placeholder="Car no., customer or JC no." value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="section" style={{ marginTop: 14 }}>
        <FilterTabs
          label="Filter by status"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'open', label: `Open · ${count('open')}` },
            { value: 'work', label: `Working · ${count('work')}` },
            { value: 'wait', label: `Waiting · ${count('wait')}` },
            { value: 'ready', label: `Ready · ${count('ready')}` },
            { value: 'done', label: 'Delivered' },
          ]}
        />
      </div>
      <div className="section section--tight stack">
        {shown.length === 0 && <Empty title="No job cards here">{q ? 'Try another search.' : 'Nothing in this status right now.'}</Empty>}
        {shown.map((r) => (
          <Link key={r.job.id} to={r.chip === 'ready' || r.chip === 'done' ? `/jobs/${r.job.id}/bill` : `/jobs/${r.job.id}`} className="list-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
            <span className="row-between">
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', letterSpacing: '.04em' }}>{r.job.number}</span>
              <StatusBadge chip={r.chip} />
            </span>
            <span className="row-between" style={{ alignItems: 'flex-start' }}>
              <span className="flex-1">
                <span className="list-card__title">{carTitle(r.car)}</span>
                <span className="row" style={{ gap: 8, marginTop: 4, fontSize: 12, color: 'var(--muted)' }}>
                  <Plate>{r.car?.number}</Plate>
                  {r.cust?.name}
                </span>
              </span>
            </span>
            <span className="row-between" style={{ fontSize: 12, color: 'var(--muted)', borderTop: '1px solid var(--line-3)', paddingTop: 8 }}>
              <span>
                {staffName(data.staff, r.job.mechanicId)} · {when(r)}
              </span>
              <strong style={{ fontSize: 14, color: 'var(--ink)' }}>{money(jobTotal(r.job))}</strong>
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}
