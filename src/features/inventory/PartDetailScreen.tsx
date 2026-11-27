import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { afterNavigation, useSheetLinkState } from '@/app/navigation'
import { DeleteAction, Sheet, TopBar, dismissTopSheet, NotFound } from '@/components/layout'
import { Icon, TextField, toast } from '@/components/ui'
import { isLow, marginPct } from '@/domain/stock'
import type { StockMove } from '@/domain/types'
import { fmtDayMonth } from '@/lib/date'
import { money, parseAmount } from '@/lib/format'
import { useAppStore } from '@/store'
import { usePart, useSupplier } from '@/store/selectors'

const moveLink = (m: StockMove, purchases: { id: string; supplierId: string }[]) => {
  if (m.type === 'job' && m.refId) return `/jobs/${m.refId}`
  if (m.type === 'purchase' && m.refId) {
    const p = purchases.find((x) => x.id === m.refId)
    return p ? `/suppliers/${p.supplierId}` : undefined
  }
  return undefined
}

export function PartDetailScreen() {
  const { id } = useParams()
  const part = usePart(id)
  const supplier = useSupplier(part?.supplierId)
  const moves = useAppStore((s) => s.stockMoves)
  const purchases = useAppStore((s) => s.purchases)
  const adjustStock = useAppStore((s) => s.adjustStock)
  const sheet = useSheetLinkState()
  const navigate = useNavigate()
  const [adjusting, setAdjusting] = useState(false)
  const [count, setCount] = useState('')
  const [note, setNote] = useState('')
  if (!part) return <NotFound back="/store" what="part" />

  const mine = moves.filter((m) => m.partId === part.id).sort((a, b) => b.date.localeCompare(a.date))
  const low = isLow(part)

  return (
    <div className="screen">
      <TopBar
        back="/store"
        title="Part details"
        right={
          <Link to={`/store/parts/${part.id}/edit`} state={sheet} className="btn btn--outline btn--sm">
            Edit
          </Link>
        }
      />
      <section className="section card">
        <div className="eyebrow">
          {part.code} · {part.category}
        </div>
        <h1 className="display" style={{ fontSize: 22, fontWeight: 700, marginTop: 2 }}>{part.name}</h1>
        <div className="row-between" style={{ marginTop: 14, alignItems: 'flex-end' }}>
          <div>
            <div className="eyebrow">In stock</div>
            <div className="big-num" style={{ fontSize: 40, color: low ? 'var(--red)' : 'var(--ink)' }}>
              {part.qty} <span style={{ fontSize: 15, fontFamily: 'var(--font-body)', letterSpacing: 0, fontWeight: 500, color: 'var(--muted)' }}>{part.unit.toLowerCase()}{part.qty === 1 ? '' : 's'}</span>
            </div>
          </div>
          <span className={'badge ' + (low ? 'badge--red' : 'badge--ready')}>{low ? `Below min. ${part.min}` : `Min. ${part.min}`}</span>
        </div>
        <div className="grid-2" style={{ marginTop: 14 }}>
          <Link to={`/store/stock-in?part=${part.id}${part.supplierId ? '&supplier=' + part.supplierId : ''}`} className="btn btn--dark btn--md">
            + Stock in
          </Link>
          <button
            type="button"
            className="btn btn--outline btn--md"
            onClick={() => {
              setCount(String(part.qty))
              setAdjusting(true)
            }}
          >
            Adjust count
          </button>
        </div>
      </section>

      <section aria-label="Prices" className="section section--tight grid-2">
        <div className="card" style={{ padding: 14 }}>
          <div className="eyebrow">Buying price</div>
          <div className="display" style={{ fontSize: 22, fontWeight: 700 }}>{money(part.buy)}</div>
        </div>
        <div className="card" style={{ padding: 14 }}>
          <div className="eyebrow">Selling price</div>
          <div className="display" style={{ fontSize: 22, fontWeight: 700 }}>{money(part.sell)}</div>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--green)' }}>{marginPct(part)}% margin</div>
        </div>
      </section>

      <section aria-label="Part info" className="section">
        <h2 className="h2" style={{ marginBottom: 10 }}>Info</h2>
        <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
          <dl className="dl">
            <dt>Brand</dt>
            <dd>{part.brand || '—'}</dd>
            <dt>HSN code · GST</dt>
            <dd>
              {part.hsn || '—'} · {part.gstRate}%
            </dd>
            <dt>Rack / bin</dt>
            <dd>{part.rack || '—'}</dd>
            <dt>Fits</dt>
            <dd>{part.fits || '—'}</dd>
            <dt>Supplier</dt>
            <dd>{supplier ? <Link to={`/suppliers/${supplier.id}`}>{supplier.name}</Link> : '—'}</dd>
          </dl>
        </div>
      </section>

      <section aria-label="Stock movement" className="section">
        <h2 className="h2" style={{ marginBottom: 10 }}>Stock in & out</h2>
        <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
          {mine.length === 0 && <p className="muted" style={{ fontSize: 13 }}>No movement yet.</p>}
          {mine.map((m) => {
            const to = moveLink(m, purchases)
            const inner = (
              <>
                <span className={'ico ico--sm ' + (m.qty > 0 ? 'ico--green' : 'ico--red')}>
                  <Icon name={m.qty > 0 ? 'download' : 'upload'} size={16} />
                </span>
                <span className="flex-1">
                  <span className="line-row__title">{m.note}</span>
                  <span className="line-row__sub">{fmtDayMonth(m.date)}</span>
                </span>
                <strong className={m.qty > 0 ? 'amt-in' : 'amt-out'}>
                  {m.qty > 0 ? '+ ' : '− '}
                  {Math.abs(m.qty)}
                </strong>
              </>
            )
            return to ? (
              <Link key={m.id} to={to} className="line-row">
                {inner}
              </Link>
            ) : (
              <div key={m.id} className="line-row">
                {inner}
              </div>
            )
          })}
        </div>
      </section>

      <section className="section danger-zone">
        <DeleteAction
          label="Delete part"
          title={`Delete ${part.name}?`}
          onDelete={() => {
            navigate('/store', { replace: true })
            afterNavigation(() => useAppStore.getState().deletePart(part.id))
            toast(`${part.name} deleted`)
          }}
        >
          The part and its stock history are removed from the store. Job cards and bills that used it keep their lines as they are.
        </DeleteAction>
      </section>

      {adjusting && (
        <Sheet
          title="Adjust stock count"
          sub={part.name}
          fallback={`/store/parts/${part.id}`}
          onClose={() => setAdjusting(false)}
          onSubmit={() => {
            adjustStock(part.id, parseAmount(count), note || 'Count adjusted')
            toast('Stock updated')
            dismissTopSheet(() => setAdjusting(false))
          }}
        >
          <TextField label="Actual count on shelf" inputMode="decimal" value={count} onChange={(e) => setCount(e.target.value)} autoFocus />
          <TextField label="Reason" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Damaged, recount" />
          <div className="note note--plain">
            System shows {part.qty}. Difference: {(parseAmount(count) - part.qty).toFixed(2).replace(/\.00$/, '')}
          </div>
          <button type="submit" className="btn btn--primary">Save count</button>
        </Sheet>
      )}
    </div>
  )
}
