import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSheetLinkState } from '@/app/navigation'
import { PageHeader } from '@/components/layout'
import { Bar, Empty, FilterTabs, Icon, SearchInput, toast } from '@/components/ui'
import { isLow, marginPct, stockBarPct, stockValue } from '@/domain/stock'
import { money } from '@/lib/format'
import { useAppStore } from '@/store'

type Tab = 'low' | 'all' | 'ok'

export function StoreScreen() {
  const parts = useAppStore((s) => s.parts)
  const suppliers = useAppStore((s) => s.suppliers)
  const sheet = useSheetLinkState()
  const low = parts.filter(isLow)
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || (low.length ? 'low' : 'all')
  const setTab = (t: Tab) => setParams({ tab: t }, { replace: true })
  const [q, setQ] = useState('')
  const searchRef = useRef<HTMLDivElement>(null)

  const n = q.trim().toLowerCase()
  const shown = parts
    .filter((p) => (tab === 'all' ? true : tab === 'low' ? isLow(p) : !isLow(p)))
    .filter((p) => !n || [p.name, p.code, p.fits, p.category].join(' ').toLowerCase().includes(n))
    .sort((a, b) => a.name.localeCompare(b.name))
  const lowSuppliers = [...new Set(low.map((p) => suppliers.find((s) => s.id === p.supplierId)?.name).filter(Boolean))]

  return (
    <div className="screen screen--nav">
      <PageHeader
        title="Store"
        sub={`${parts.length} parts · stock value ${money(stockValue(parts))}`}
        right={
          <>
            <Link to="/store/parts/new" state={sheet} className="icon-btn icon-btn--lg icon-btn--accent" aria-label="Add new part">
              <Icon name="plus" size={24} stroke={2.2} />
            </Link>
            <button
              type="button"
              className="icon-btn icon-btn--lg"
              aria-label="Scan barcode"
              onClick={() => {
                searchRef.current?.querySelector('input')?.focus()
                toast('Scan with a barcode scanner, or type the part no.')
              }}
            >
              <Icon name="barcode" />
            </button>
          </>
        }
      />
      <div className="section grid-2" style={{ marginTop: 16 }}>
        <Link to="/store/stock-in" className="btn btn--dark" style={{ height: 56 }}>
          <Icon name="download" /> Buy / Stock in
        </Link>
        <Link to="/store/counter-sale" state={sheet} className="btn btn--primary" style={{ height: 56 }}>
          <Icon name="tag" /> Sell counter
        </Link>
      </div>
      {low.length > 0 && (
        <Link to="/store/reorder" state={sheet} className="section section--tight alert-card alert-card--warn">
          <span className="ico ico--warn">
            <Icon name="warn" />
          </span>
          <span className="flex-1">
            <span className="alert-card__title">
              {low.length} part{low.length > 1 ? 's' : ''} below minimum
            </span>
            <span className="alert-card__sub" style={{ color: 'var(--warn-text)' }}>Order from {lowSuppliers.join(', ') || 'your supplier'}</span>
          </span>
          <span className="alert-card__action" style={{ color: 'var(--accent-deep)' }}>Order</span>
        </Link>
      )}
      <div className="section section--tight" ref={searchRef}>
        <SearchInput label="Search parts" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Part name or part number" />
      </div>
      <div className="section" style={{ marginTop: 14 }}>
        <FilterTabs
          label="Filter parts"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'low', label: `Low stock · ${low.length}` },
            { value: 'all', label: 'All parts' },
            { value: 'ok', label: 'In stock' },
          ]}
        />
      </div>
      <div className="section section--tight stack">
        {shown.length === 0 && <Empty title={tab === 'low' && !n ? 'Nothing is running low' : 'No parts found'}>{tab === 'low' && !n ? 'All parts are above minimum stock.' : 'Try another name or add a new part.'}</Empty>}
        {shown.map((p) => {
          const lowP = isLow(p)
          return (
            <Link key={p.id} to={`/store/parts/${p.id}`} className="list-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
              <span className="row-between" style={{ alignItems: 'flex-start' }}>
                <span className="flex-1">
                  <span className="list-card__title">{p.name}</span>
                  <span className="list-card__sub">
                    {p.code} · {p.rack || 'No rack'}
                  </span>
                </span>
                <span style={{ textAlign: 'right' }}>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: lowP ? 'var(--red)' : 'var(--ink)' }}>{p.qty} in stock</span>
                  <span className="eyebrow">min {p.min}</span>
                </span>
              </span>
              <Bar pct={stockBarPct(p)} color={lowP ? '#DC2626' : 'var(--green)'} />
              <span className="row-between" style={{ fontSize: 12, color: 'var(--muted)' }}>
                <span>
                  Buy <strong style={{ color: 'var(--ink)' }}>{money(p.buy)}</strong> · Sell <strong style={{ color: 'var(--ink)' }}>{money(p.sell)}</strong>
                </span>
                <span style={{ color: 'var(--green)', fontWeight: 600 }}>{marginPct(p)}% margin</span>
              </span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
