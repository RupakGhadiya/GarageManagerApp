import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useSheetLinkState } from '@/app/navigation'
import { TopBar } from '@/components/layout'
import { Empty, Icon, type IconName } from '@/components/ui'
import { buildAlerts, type AlertKind } from '@/domain/alerts'
import { lastBackupAt } from '@/data/storage'
import { useAppData, useAppStore } from '@/store'

const ICON: Record<AlertKind, [IconName, string]> = {
  warn: ['warn', 'ico--warn'],
  due: ['rupee', 'ico--red'],
  ok: ['check', 'ico--green'],
  car: ['car', 'ico--blue'],
  cloud: ['cloud', 'ico--blue'],
}
/** Alert targets that are sheets. */
const SHEETS = ['/store/reorder', '/whatsapp', '/customers/callback', '/suppliers/']

export function AlertsScreen() {
  const data = useAppData()
  const markAlertsRead = useAppStore((s) => s.markAlertsRead)
  const sheet = useSheetLinkState()
  const alerts = useMemo(() => buildAlerts(data, lastBackupAt()), [data])
  const groups = (['Today', 'This week'] as const).map((g) => ({ title: g, items: alerts.filter((a) => a.group === g) })).filter((g) => g.items.length)
  const unread = alerts.filter((a) => !data.readAlerts.includes(a.id))

  return (
    <div className="screen">
      <TopBar back="/" title="Alerts" right={unread.length > 0 ? <button type="button" className="link-btn" onClick={() => markAlertsRead(alerts.map((a) => a.id))}>Mark all read</button> : undefined} />
      {groups.length === 0 && <div className="section"><Empty title="All clear">No alerts right now.</Empty></div>}
      {groups.map((g) => (
        <section key={g.title} className="section">
          <h2 className="label-up" style={{ marginBottom: 10 }}>{g.title}</h2>
          <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
            {g.items.map((a) => {
              const isSheet = SHEETS.some((s) => a.to.startsWith(s) && (s !== '/suppliers/' || a.to.endsWith('/pay')))
              const isUnread = !data.readAlerts.includes(a.id)
              return (
                <Link key={a.id} to={a.to} state={isSheet ? sheet : undefined} className="line-row" onClick={() => markAlertsRead([a.id])}>
                  <span className={'ico ico--sm ' + ICON[a.kind][1]}><Icon name={ICON[a.kind][0]} size={18} /></span>
                  <span className="flex-1">
                    <span className="line-row__title" style={{ fontWeight: isUnread ? 700 : 500 }}>{a.title}</span>
                    <span className="line-row__sub">{a.sub}</span>
                  </span>
                  {isUnread && <span aria-label="Unread" style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--accent)', flex: 'none' }} />}
                </Link>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
