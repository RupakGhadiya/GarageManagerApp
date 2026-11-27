import { useState } from 'react'
import { Sheet } from '@/components/layout'
import { SearchInput } from '@/components/ui'
import { isLow } from '@/domain/stock'
import type { Part } from '@/domain/types'
import { money } from '@/lib/format'

/** Local sheet to pick a store part (used by stock in and counter sale). */
export function PartPicker({ parts, exclude, priceOf, onPick, onClose }: { parts: Part[]; exclude: string[]; priceOf: (p: Part) => number; onPick: (p: Part) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const n = q.trim().toLowerCase()
  const list = parts.filter((p) => !exclude.includes(p.id) && (!n || [p.name, p.code, p.fits].join(' ').toLowerCase().includes(n)))
  return (
    <Sheet title="Add item" fallback="/store" onClose={onClose}>
      <SearchInput label="Search parts" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Part name or number" autoFocus />
      <div className="card card--flush">
        {list.length === 0 && <p className="muted" style={{ padding: 14, fontSize: 13 }}>No more parts.</p>}
        {list.map((p) => (
          <button key={p.id} type="button" onClick={() => onPick(p)} className="row" style={{ width: '100%', padding: '12px 14px', border: 'none', borderBottom: '1px solid var(--line-3)', background: '#fff', textAlign: 'left', minHeight: 56 }}>
            <span className="flex-1">
              <span className="line-row__title">{p.name}</span>
              <span className="line-row__sub" style={{ color: isLow(p) ? 'var(--red)' : undefined }}>
                {p.code} · {p.qty} in stock
              </span>
            </span>
            <strong style={{ fontSize: 14 }}>{money(priceOf(p))}</strong>
          </button>
        ))}
      </div>
    </Sheet>
  )
}
