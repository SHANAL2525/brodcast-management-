import { ArrowRight, Bell, CalendarDays, CircleCheck, Clapperboard, CreditCard, Film, MapPin, UserPlus, Users, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { broadcastDate, formatBroadcastTime } from '../../shared/time'
import { EmptyState } from '../../shared/ui/EmptyState'
import { useCurrentInstant } from '../../shared/useCurrentInstant'
import { broadcastStore } from '../../state/browserStore'
import { notificationsFor } from '../notifications/recipients'
import { paymentBalance } from '../payments/balance'
import { productionComplete } from '../production/progress'
import { dateTitle, scheduleEvents, shootingTime } from './calendar'
import { Badge, Stat } from './ManagementUI'
import { lkr } from './format'

const actions = [
  ['Add Programme', '/overall/programmes?action=new', Film, 'bg-red-50 text-red-800'],
  ['Add Employee', '/overall/employees?action=new', UserPlus, 'bg-violet-50 text-violet-800'],
  ['Book Shooting', '/overall/shooting?action=new', CalendarDays, 'bg-blue-50 text-blue-800'],
  ['Add Payment', '/overall/payments?action=new', CreditCard, 'bg-teal-50 text-teal-800'],
] as const

export function OverallDashboard() {
  const data = useStore(broadcastStore, state => state.data)
  const now = useCurrentInstant()
  if (!data) return <EmptyState title="Programme and employee records are unavailable" />
  const today = broadcastDate(now)
  const completed = data.programmes.filter(productionComplete).length
  const upcoming = scheduleEvents(data.programmes, now).filter(item => item.status === 'upcoming')
  const balances = data.programmes.map(programme => ({ programme, balance: paymentBalance(programme, data.payments, now) }))
  const due = balances.filter(item => item.balance.outstandingMinor > 0)
  const overdue = due.filter(item => item.balance.status === 'overdue')
  const warnings = [...overdue, ...due.filter(item => item.balance.status !== 'overdue')].slice(0, 3)
  const activity = data.activity.filter(entry => entry.entity.type === 'programme').sort((a, b) => b.at.localeCompare(a.at)).slice(0, 3)
  const messages = notificationsFor(data.notifications, { kind: 'overall' }).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const unread = messages.filter(item => !item.readAt).length
  const metrics = [
    ['Total programmes', data.programmes.length, Clapperboard], ['Programmes in progress', data.programmes.length - completed, Film],
    ['Finished programmes', completed, CircleCheck], ['Active employees', data.employees.filter(employee => employee.active).length, Users],
    ['Upcoming shootings', upcoming.length, CalendarDays], ['Money still due', lkr(due.reduce((sum, item) => sum + item.balance.outstandingMinor, 0)), Wallet],
  ] as const
  return <div className="space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-sm font-semibold text-red-800">{dateTitle(today, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Overall dashboard</h1>
        <p className="mt-1 text-neutral-600">Welcome back. Here is what needs your attention.</p>
      </div>
      <Link to="/overall/notifications" className="secondary-button inline-flex items-center gap-2"><Bell size={17} aria-hidden="true" /> Messages {unread > 0 && <Badge tone="red">{unread} unread</Badge>}</Link>
    </header>
    <nav aria-label="Quick actions" className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
      {actions.map(([label, to, Icon, tone]) => <Link key={to} to={to} className={`flex min-h-15 flex-wrap items-center gap-2 rounded-xl border border-neutral-200 px-3 py-2 font-semibold hover:border-neutral-400 sm:gap-3 ${tone}`}>
        <Icon size={19} aria-hidden="true" /> <span>{label}</span><ArrowRight className="ml-auto hidden sm:block" size={16} aria-hidden="true" />
      </Link>)}
    </nav>
    <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3 2xl:grid-cols-6">
      {metrics.map(([label, value, Icon]) => <Stat key={label} label={label} value={value} icon={<Icon className="shrink-0 text-red-700" size={17} aria-hidden="true" />} />)}
    </div>
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <section className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 p-4">
          <h2 className="text-lg font-bold">Upcoming shoots</h2><Link to="/overall/shooting" className="text-sm font-semibold text-red-800 underline">Open calendar</Link>
        </div>
        {upcoming.length ? <ul className="divide-y divide-neutral-100">{upcoming.slice(0, 4).map(({ programme, shooting, date }) =>
          <li key={shooting.id}><Link to={`/overall/shooting?action=view&programme=${programme.id}&id=${shooting.id}&date=${date}`} className="flex gap-3 px-4 py-3 hover:bg-neutral-50">
            <span className="flex min-w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-900">
              <span>{dateTitle(date, { month: 'short' })}</span><span className="text-xl">{Number(date.slice(-2))}</span>
            </span>
            <span className="min-w-0"><span className="block break-words font-semibold">{programme.name}</span>
              <span className="block text-sm text-neutral-700">{shootingTime(shooting.scheduledAt)} · {data.employees.find(person => person.id === shooting.producerId)?.name ?? 'Producer unavailable'}</span>
              <span className="inline-flex items-center gap-1 text-sm text-neutral-600"><MapPin size={14} aria-hidden="true" /> {shooting.location || 'Location to be set'}</span>
            </span>
          </Link></li>)}</ul> : <EmptyState title="No upcoming shoots" />}
      </section>
      <section className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 p-4">
          <h2 className="text-lg font-bold">Payments to check</h2><Link to="/overall/payments" className="text-sm font-semibold text-red-800 underline">View all payments</Link>
        </div>
        {warnings.length ? <ul className="divide-y divide-neutral-100">{warnings.map(({ programme, balance }) =>
          <li key={programme.id}><Link to={`/overall/payments?action=view&programme=${programme.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-neutral-50">
            <span><span className="block font-semibold">{programme.name}</span><span className="text-sm text-neutral-700">{lkr(balance.outstandingMinor)} still due</span></span>
            <Badge tone={balance.status === 'overdue' ? 'red' : 'amber'}>{balance.status === 'overdue' ? 'Overdue' : 'Payment due'}</Badge>
          </Link></li>)}</ul> : <EmptyState title="No balances to check" />}
      </section>
    </div>
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="rounded-xl border border-neutral-200 bg-white p-4">
        <div className="flex flex-wrap justify-between gap-2"><h2 className="font-bold">Recent messages</h2><Link to="/overall/notifications" className="text-sm font-semibold text-red-800 underline">View all messages</Link></div>
        {messages.length ? <ul className="mt-2 divide-y divide-neutral-100">{messages.slice(0, 3).map(item => <li key={item.id} className="py-2 text-sm">
          <strong>{item.title}</strong> <span className="text-neutral-700">· {item.message}</span>
        </li>)}</ul> : <p className="mt-3 text-sm text-neutral-600">No messages yet.</p>}
      </section>
      <section className="rounded-xl border border-neutral-200 bg-white p-4">
        <div className="flex flex-wrap justify-between gap-2"><h2 className="font-bold">Latest programme changes</h2><Link to="/overall/programmes?activity=all" className="text-sm font-semibold text-red-800 underline">View all activity</Link></div>
        {activity.length ? <ul className="mt-2 divide-y divide-neutral-100">{activity.map(item => <li key={item.id} className="py-2 text-sm">
          <strong>{item.action}</strong><p className="text-neutral-700">{data.programmes.find(programme => programme.id === item.entity.id)?.name ?? 'Programme'} · {formatBroadcastTime(item.at)}</p>
        </li>)}</ul> : <p className="mt-3 text-sm text-neutral-600">No programme changes yet.</p>}
      </section>
    </div>
  </div>
}
