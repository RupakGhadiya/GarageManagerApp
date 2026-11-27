import { NavLink } from 'react-router-dom'
import { Icon, type IconName } from '@/components/ui'

const TABS: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/jobs', label: 'Jobs', icon: 'wrench' },
  { to: '/customers', label: 'Customers', icon: 'users' },
  { to: '/store', label: 'Store', icon: 'box' },
  { to: '/more', label: 'More', icon: 'grid' },
]

export function BottomNav() {
  return (
    <nav aria-label="Main" className="bottom-nav">
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <Icon name={t.icon} size={22} />
          {t.label}
        </NavLink>
      ))}
    </nav>
  )
}
