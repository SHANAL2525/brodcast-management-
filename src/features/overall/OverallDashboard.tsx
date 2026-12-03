import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { formatBroadcastTime } from '../../shared/time'
import { EmptyState } from '../../shared/ui/EmptyState'
import { useCurrentInstant } from '../../shared/useCurrentInstant'
import { broadcastStore } from '../../state/browserStore'
import { notificationsFor } from '../notifications/recipients'
import { paymentBalance } from '../payments/balance'
import { productionComplete } from '../production/progress'
import { lkr } from './format'
import { card, OverallAction, OverallHeading } from './OverallUI'

export function OverallDashboard() {
  const data = useStore(broadcastStore, state => state.data)
  const now = useCurrentInstant()
  if (!data) return <EmptyState title="Operational data unavailable" />
  const completed = data.programmes.filter(productionComplete).length
  const upcoming = data.programmes.flatMap(programme => programme.shootings
    .filter(shooting => !shooting.completedAt && shooting.scheduledAt >= now).map(shooting => ({ programme, shooting })))
    .sort((a, b) => a.shooting.scheduledAt.localeCompare(b.shooting.scheduledAt))
  const balances = data.programmes.map(programme => paymentBalance(programme, data.payments, now))
  const outstanding = balances.reduce((sum, entry) => sum + entry.outstandingMinor, 0)
  const overdue = balances.filter(entry => entry.status === 'overdue')
  const recent = data.activity.filter(entry => entry.entity.type === 'programme').sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6)
  const alerts = notificationsFor(data.notifications, { kind: 'overall' }).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6)
  const metrics = [
    ['Total programmes', data.programmes.length], ['Active programmes', data.programmes.length - completed],
    ['Completed programmes', completed], ['Active employees', data.employees.filter(employee => employee.active).length],
    ['Upcoming shootings', upcoming.length], ['Outstanding payments', lkr(outstanding)],
  ]
  return <>
    <OverallHeading title="Overall dashboard" />
    <nav aria-label="Quick actions" className="mb-4 flex flex-wrap gap-2">
      <OverallAction to="/overall/programmes?action=new">Create Programme</OverallAction>
      <OverallAction to="/overall/employees?action=new">Add Employee</OverallAction>
      <OverallAction to="/overall/payments?action=new">Record Payment</OverallAction>
      <OverallAction to="/overall/shooting?action=new">Schedule Shooting</OverallAction>
    </nav>
    <dl className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-3">
      {metrics.map(([label, value]) => <div key={label} className={`${card} p-4`}>
        <dt className="text-sm font-semibold text-neutral-700">{label}</dt><dd className="mt-1 break-words text-xl font-semibold tabular-nums sm:text-2xl">{value}</dd>
        {label === 'Outstanding payments' && <p className="mt-1 text-xs text-neutral-600">{overdue.length} overdue · {lkr(overdue.reduce((sum, entry) => sum + entry.outstandingMinor, 0))}</p>}
      </div>)}
    </dl>
    <div className="grid gap-4 xl:grid-cols-3">
      <section className={card}>
        <h2 className="border-b border-neutral-200 p-4 text-sm font-semibold"><Link className="hover:text-red-800" to="/overall/shooting">Upcoming shootings</Link></h2>
        {upcoming.length ? <ul className="divide-y divide-neutral-100">{upcoming.slice(0, 6).map(({ programme, shooting }) =>
          <li key={shooting.id} className="px-4 py-2.5 text-sm"><p className="font-semibold">{programme.name} · Shooting {shooting.number}</p>
            <p className="text-xs text-neutral-600">{formatBroadcastTime(shooting.scheduledAt)}{shooting.location && ` · ${shooting.location}`}</p></li>,
        )}</ul> : <EmptyState title="No upcoming shootings" />}
      </section>
      <section className={card}>
        <h2 className="border-b border-neutral-200 p-4 text-sm font-semibold">Recent programme activity</h2>
        {recent.length ? <ul className="divide-y divide-neutral-100">{recent.map(entry => <li key={entry.id} className="px-4 py-2.5 text-sm">
          <p className="font-semibold">{entry.action}</p>
          <p className="text-neutral-700">{data.programmes.find(programme => programme.id === entry.entity.id)?.name ?? entry.entity.id}</p>
          <p className="text-xs text-neutral-600">{entry.actor.name} · {formatBroadcastTime(entry.at)}</p>
        </li>)}</ul> : <EmptyState title="No programme activity" />}
      </section>
      <section className={card}>
        <h2 className="border-b border-neutral-200 p-4 text-sm font-semibold"><Link className="hover:text-red-800" to="/overall/notifications">Recent notifications</Link></h2>
        {alerts.length ? <ul className="divide-y divide-neutral-100">{alerts.map(item => <li key={item.id} className="px-4 py-2.5 text-sm">
          <p className="font-semibold">{item.title}{!item.readAt && <span className="ml-2 text-xs text-red-800">Unread</span>}</p>
          <p className="text-neutral-700">{item.message}</p><p className="text-xs text-neutral-600">{formatBroadcastTime(item.createdAt)}</p>
        </li>)}</ul> : <EmptyState title="No notifications" />}
      </section>
    </div>
  </>
}
