import type { ReactNode } from 'react'
import { JOB_CHIP_LABEL, type JobChip } from '@/domain/billing'
import { initials } from '@/lib/format'

export const Plate = ({ children, variant }: { children: ReactNode; variant?: 'light' | 'xl' }) => (
  <span className={'plate' + (variant ? ' plate--' + variant : '')}>{children}</span>
)

export const Avatar = ({ name, size, accent }: { name: string; size?: 'sm' | 'lg'; accent?: boolean }) => (
  <span className={'avatar' + (size ? ' avatar--' + size : '') + (accent ? ' avatar--accent' : '')} aria-hidden="true">
    {initials(name)}
  </span>
)

export const StatusBadge = ({ chip }: { chip: JobChip }) => <span className={'badge badge--' + chip}>{JOB_CHIP_LABEL[chip]}</span>

export const Badge = ({ tone, children }: { tone: 'work' | 'wait' | 'ready' | 'done' | 'red' | 'online'; children: ReactNode }) => (
  <span className={'badge badge--' + tone}>{children}</span>
)

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="empty">
    <strong>{title}</strong>
    {children}
  </div>
)

/** Simple stock / share bar. */
export const Bar = ({ pct, color }: { pct: number; color: string }) => (
  <div className="bar">
    <div className="bar__fill" style={{ width: `${pct}%`, background: color }} />
  </div>
)
