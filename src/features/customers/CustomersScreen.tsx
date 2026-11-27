import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSheetLinkState } from '@/app/navigation'
import { PageHeader } from '@/components/layout'
import { Avatar, Empty, FilterTabs, Icon, SearchInput } from '@/components/ui'
import { customerBalance, isOldCustomer, lastVisit } from '@/domain/accounts'
import { relDay } from '@/lib/date'
import { money } from '@/lib/format'
import { useAppData } from '@/store'

type Filter = 'all' | 'due' | 'old'

export function CustomersScreen() {
  const data = useAppData()
  const sheet = useSheetLinkState()
  const [params, setParams] = useSearchParams()
  const filter = (params.get('filter') as Filter) || 'all'
  const [q, setQ] = useState('')

  const rows = data.customers
    .map((c) => {
      const cars = data.cars.filter((x) => x.customerId === c.id)
      const lv = lastVisit(c.id, data.jobs)
      return { c, cars, lv, bal: customerBalance(c.id, data.jobs, data.payments), old: isOldCustomer(c, data.jobs) }
    })
    .sort((a, b) => (b.lv ?? b.c.createdAt).localeCompare(a.lv ?? a.c.createdAt))

  const dueCount = rows.filter((r) => r.bal.balance > 0).length
  const oldCount = rows.filter((r) => r.old).length
  const needle = q.trim().toLowerCase().replace(/\s/g, '')
  const shown = rows.filter((r) => {
    if (filter === 'due' && r.bal.balance <= 0) return false
    if (filter === 'old' && !r.old) return false
    if (!needle) return true
    return [r.c.name, r.c.mobile, ...r.cars.map((x) => x.number + x.model)].join(' ').toLowerCase().replace(/\s/g, '').includes(needle)
  })

  return (
    <div className="screen screen--nav">
      <PageHeader
        title="Customers"
        sub={`${data.customers.length} customers · ${data.cars.length} cars`}
        right={
          <Link to="/customers/new" state={sheet} className="icon-btn icon-btn--lg icon-btn--accent" aria-label="Add customer">
            <Icon name="plus" size={24} stroke={2.2} />
          </Link>
        }
      />
      <div className="section" style={{ marginTop: 16 }}>
        <SearchInput label="Search customers" placeholder="Name, mobile no. or car number" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="section" style={{ marginTop: 14 }}>
        <FilterTabs
          label="Filter customers"
          value={filter}
          onChange={(f) => setParams(f === 'all' ? {} : { filter: f }, { replace: true })}
          options={[
            { value: 'all', label: `All · ${data.customers.length}` },
            { value: 'due', label: `Payment due · ${dueCount}` },
            { value: 'old', label: `Old · 6m+` },
          ]}
        />
      </div>
      {oldCount > 0 && (
        <Link to="/customers/callback" state={sheet} className="section alert-card alert-card--green" style={{ marginTop: 14, padding: '12px 14px' }}>
          <span className="ico ico--sm ico--solid-green">
            <Icon name="phone" size={18} />
          </span>
          <span className="flex-1">
            <span className="alert-card__title">
              {oldCount} old customer{oldCount > 1 ? 's' : ''} to call back
            </span>
            <span className="alert-card__sub" style={{ color: 'var(--green-deep)' }}>Send a service reminder on WhatsApp</span>
          </span>
          <span className="alert-card__action" style={{ color: 'var(--green-deep)' }}>Send</span>
        </Link>
      )}
      <div className="section section--tight stack">
        {shown.length === 0 && <Empty title="No customers found">{q ? 'Try another name, number or car.' : 'Add your first customer.'}</Empty>}
        {shown.map(({ c, cars, lv, bal, old }) => (
          <Link key={c.id} to={`/customers/${c.id}`} className="list-card">
            <Avatar name={c.name} />
            <span className="flex-1">
              <span className="list-card__title">{c.name}</span>
              <span className="list-card__sub">
                {cars[0] ? `${cars[0].model} · ${cars[0].number}` : 'No car added'}
                {cars.length > 1 ? ` +${cars.length - 1}` : ''}
              </span>
              <span className="list-card__sub" style={{ marginTop: 2 }}>{lv ? `Last visit ${relDay(lv)}` : 'No visits yet'}</span>
            </span>
            <span style={{ textAlign: 'right', flex: 'none' }}>
              {bal.balance > 0 ? (
                <>
                  <span style={{ display: 'block', fontSize: 11, color: 'var(--red)', fontWeight: 600 }}>DUE</span>
                  <span style={{ display: 'block', fontSize: 15, fontWeight: 700, color: 'var(--red)' }}>{money(bal.balance)}</span>
                </>
              ) : (
                <span className="row" style={{ gap: 4, fontSize: 12, fontWeight: 600, color: 'var(--green)' }}>
                  <Icon name="check" size={14} stroke={2.6} />
                  Paid
                </span>
              )}
              {old && (
                <span className="badge badge--wait" style={{ marginTop: 6 }}>
                  Call back
                </span>
              )}
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}
