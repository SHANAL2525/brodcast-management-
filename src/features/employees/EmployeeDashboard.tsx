import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useStore } from 'zustand'
import { channels, stages, type BroadcastData, type Employee, type Programme } from '../../domain/models'
import { formatBroadcastTime } from '../../shared/time'
import { EmptyState } from '../../shared/ui/EmptyState'
import { useCurrentInstant } from '../../shared/useCurrentInstant'
import { broadcastStore } from '../../state/browserStore'
import { ActivityTimeline } from '../admin/ActivityTimeline'
import { stageComplete } from '../admin/monitoring'
import { notificationsFor } from '../notifications/recipients'
import { card, Field, field } from '../overall/OverallUI'
import { roleLabels } from '../overall/operations'
import { productionComplete, shootingProgress } from '../production/progress'
import { employeeForCode } from '../production/workflow'
import { EmployeeAvatar } from './EmployeeAvatar'
import { EmployeeProgramme } from './EmployeeProgramme'
import { filterPersonal, markPersonalRead, personalTasks, programmesFor, responsibility } from './personal'

const sections = [
  ['dashboard', 'Dashboard'], ['programmes', 'My Programmes'], ['tasks', 'My Tasks'],
  ['notifications', 'Notifications'], ['activity', 'Activity History'], ['profile', 'Profile'],
] as const

function ProgrammeCards({ programmes, employee, link }: {
  programmes: Programme[]; employee: Employee; link: (id: string) => string
}) {
  if (!programmes.length) return <EmptyState title="No matching assigned programmes" />
  return <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">{programmes.map(programme => {
    const shoots = shootingProgress(programme)
    const personal = personalTasks(programme, employee)
    const scheduled = programme.shootings.filter(item => !item.completedAt)
      .sort((first, second) => first.scheduledAt.localeCompare(second.scheduledAt))[0]
    return <li key={programme.id} className={card}>
      <Link className="block h-full space-y-2 p-4 hover:bg-red-50/40 focus-visible:outline-offset-[-3px]" to={link(programme.id)}>
        <div><h3 className="font-semibold">{programme.name}</h3><p className="break-all text-xs text-neutral-600">{programme.id}</p></div>
        <p className="text-sm">{programme.channel} · {programme.type} · {roleLabels[employee.role]}</p>
        <p className="text-sm font-semibold">Shooting {shoots.completed}/{shoots.planned} · Production {stages.filter(stage => stageComplete(programme, stage)).length}/{stages.length}</p>
        <p className="text-sm">{personal.every(task => task.done) ? 'Personal tasks completed' : 'Personal tasks pending'} · {productionComplete(programme) ? 'Production completed' : 'Active production'}</p>
        <p className="text-sm font-medium text-neutral-700">{responsibility(programme, employee)}</p>
        {scheduled && <p className="text-xs text-neutral-600">Next scheduled shooting {formatBroadcastTime(scheduled.scheduledAt)}</p>}
      </Link>
    </li>
  })}</ul>
}

function PersonalWorkspace({ data, employee }: { data: BroadcastData; employee: Employee }) {
  const now = useCurrentInstant()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [channel, setChannel] = useState('')
  const [task, setTask] = useState('')
  const [status, setStatus] = useState('')
  const [notice, setNotice] = useState('')
  const section = sections.find(([key]) => key === params.get('section'))?.[0] ?? 'dashboard'
  const programmes = programmesFor(data, employee)
  const selected = programmes.find(item => item.id === params.get('programme'))
  const visible = filterPersonal(programmes, employee, search, channel, task, status)
  const tasks = programmes.flatMap(programme => personalTasks(programme, employee).map(task => ({ programme, ...task })))
  const notifications = notificationsFor(data.notifications, { kind: 'employee', employeeId: employee.id }).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const unread = notifications.filter(item => !item.readAt).length
  const history = data.activity.filter(entry => entry.actor.kind === 'employee' && entry.actor.id === employee.id)
    .sort((a, b) => a.at.localeCompare(b.at))
  const upcoming = employee.role === 'producer' ? programmes.flatMap(programme => programme.shootings
    .filter(shooting => !shooting.completedAt && shooting.producerId === employee.id && shooting.scheduledAt >= now)
    .map(shooting => ({ programme, shooting }))).sort((a, b) => a.shooting.scheduledAt.localeCompare(b.shooting.scheduledAt)) : []
  const link = (id: string) => `?section=${section}&programme=${encodeURIComponent(id)}`
  const notifyRead = (id?: string) => {
    try {
      broadcastStore.commit(current => markPersonalRead(current, employee.id, new Date().toISOString(), id))
      setNotice('')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to save the notification.')
    }
  }

  return <div className="mx-auto max-w-screen-2xl space-y-4">
    <header className={`${card} flex flex-wrap items-center gap-3 p-4`}>
      <EmployeeAvatar key={employee.avatarUrl} employee={employee} large />
      <div className="min-w-0 flex-1"><h1 className="break-words text-2xl font-semibold">{employee.name}</h1>
        <p className="text-sm text-neutral-700">{employee.code} · {employee.designation}</p>
        <p className="text-xs text-neutral-600">{employee.channels.join(' · ')}</p>
      </div>
      <Link className="secondary-button inline-flex items-center" to="/employee">Switch development profile</Link>
    </header>
    <nav aria-label="Employee dashboard" className="flex flex-wrap gap-2 rounded-md border border-neutral-200 bg-white p-2">
      {sections.map(([key, label]) => <Link to={`?section=${key}`} key={key} aria-current={section === key ? 'page' : undefined}
        className="inline-flex min-h-10 items-center rounded px-3 text-sm font-semibold text-neutral-700 hover:bg-neutral-100 aria-[current=page]:bg-red-50 aria-[current=page]:text-red-800">
        {label}{key === 'notifications' && unread > 0 ? ` (${unread})` : ''}
      </Link>)}
    </nav>

    {section === 'dashboard' && <>
      <dl className="grid grid-cols-3 gap-2">{[
        ['Assigned programmes', programmes.length], ['Pending tasks', tasks.filter(task => !task.done).length],
        ['Completed tasks', tasks.filter(task => task.done).length],
      ].map(([label, count]) => <div key={label} className={`${card} p-3 sm:p-4`}><dt className="text-xs font-semibold text-neutral-700 sm:text-sm">{label}</dt>
        <dd className="mt-1 text-xl font-semibold">{count}</dd></div>)}</dl>
      <div className="grid gap-3 lg:grid-cols-2">
        {employee.role === 'producer' && <section className={`${card} space-y-2 p-4`}>
          <h2 className="section-title">Upcoming shootings</h2>
          {upcoming.length ? <ul className="space-y-2">{upcoming.slice(0, 6).map(({ programme, shooting }) => <li key={shooting.id} className="text-sm">
            <Link className="font-semibold text-red-800 underline" to={link(programme.id)}>{programme.name} · Shooting {shooting.number}</Link>
            <p>{formatBroadcastTime(shooting.scheduledAt)}{shooting.location && ` · ${shooting.location}`}</p>
          </li>)}</ul> : <EmptyState title="No upcoming shootings" />}
        </section>}
        <section className={`${card} space-y-2 p-4`}>
          <h2 className="section-title"><Link className="hover:text-red-800" to="?section=notifications">Recent notifications</Link></h2>
          {notifications.length ? <ul className="space-y-2">{notifications.slice(0, 4).map(item => <li key={item.id} className="text-sm">
            <p className="font-semibold">{item.title}{!item.readAt && <span className="ml-2 text-xs text-red-800">Unread</span>}</p>
            <p className="break-words">{item.message}</p>
            <p className="text-xs text-neutral-600">{formatBroadcastTime(item.createdAt)}</p>
          </li>)}</ul> : <EmptyState title="No personal notifications" />}
        </section>
        <section className={`${card} space-y-3 p-4`}>
          <h2 className="section-title"><Link to="?section=activity" className="hover:text-red-800">Recent activity</Link></h2>
          <ActivityTimeline entries={history.slice(-4)} employees={data.employees} />
        </section>
      </div>
      <h2 className="section-title">My programmes</h2>
      <ProgrammeCards programmes={programmes} employee={employee} link={link} />
    </>}
    {section === 'programmes' && <>
      <h2 className="section-title">My programmes</h2>
      <div className={`${card} grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-4`}>
        <Field label="Search assigned programmes"><input type="search" className={field} value={search} onChange={event => setSearch(event.target.value)} placeholder="Programme name or ID" /></Field>
        <Field label="Channel"><select aria-label="Programme channel filter" className={field} value={channel} onChange={event => setChannel(event.target.value)}>
          <option value="">All channels</option>{channels.map(item => <option key={item}>{item}</option>)}</select></Field>
        <Field label="Personal tasks"><select aria-label="Personal task filter" className={field} value={task} onChange={event => setTask(event.target.value)}>
          <option value="">All tasks</option><option value="pending">Pending tasks</option><option value="completed">Completed tasks</option></select></Field>
        <Field label="Production status"><select aria-label="Production status filter" className={field} value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">All statuses</option><option value="active">Active</option><option value="completed">Completed</option></select></Field>
      </div>
      <ProgrammeCards programmes={visible} employee={employee} link={link} />
    </>}
    {section === 'tasks' && <section className={`${card} p-4`} aria-label="My tasks">
      <h2 className="section-title">My tasks</h2>
      {tasks.length ? <ul className="divide-y divide-neutral-200">{tasks.map(entry => <li key={`${entry.programme.id}:${entry.label}`} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
        <Link to={link(entry.programme.id)} className="font-semibold text-red-800 underline">{entry.programme.name} · {entry.label}</Link>
        <span>{entry.done ? 'Completed' : 'Pending'}</span>
      </li>)}</ul> : <EmptyState title="No personal tasks" />}
    </section>}
    {section === 'notifications' && <section className={card} aria-label="Personal notifications">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 p-4">
        <h2 className="section-title">Notifications · {unread} unread</h2>
        {unread > 0 && <button className="secondary-button" onClick={() => notifyRead()}>Mark all as read</button>}
      </div>
      {notice && <p role="alert" className="p-4 text-sm text-red-900">{notice}</p>}
      {notifications.length ? <ul className="divide-y divide-neutral-200">{notifications.map(item => <li key={item.id} className="space-y-2 p-4 text-sm">
        <p className="font-semibold">{item.title}{!item.readAt && <span className="ml-2 text-xs text-red-800">Unread</span>}</p>
        <p className="break-words">{item.message}</p><p className="text-xs text-neutral-600">{formatBroadcastTime(item.createdAt)}</p>
        <div className="flex flex-wrap items-center gap-3">
          {programmes.some(programme => programme.id === item.programmeId) && <Link className="font-semibold text-red-800 underline" to={link(item.programmeId)}>Open related programme</Link>}
          {!item.readAt && <button className="secondary-button" onClick={() => notifyRead(item.id)}>Mark as read</button>}
        </div>
      </li>)}</ul> : <EmptyState title="No personal notifications" />}
    </section>}
    {section === 'activity' && <section className={`${card} space-y-4 p-4`}><h2 className="section-title">Personal activity history</h2>
      <ActivityTimeline entries={history} employees={data.employees} />
    </section>}
    {section === 'profile' && <section className={`${card} space-y-3 p-4`}><h2 className="section-title">Profile</h2>
      <dl className="grid grid-cols-2 gap-4 text-sm">{[
        ['Name', employee.name], ['Permanent code', employee.code], ['Designation', employee.designation],
        ['Role', roleLabels[employee.role]], ['Channels', employee.channels.join(' · ')], ['Contact', employee.contact || 'None'],
      ].map(([label, value]) => <div key={label}><dt className="text-neutral-600">{label}</dt><dd className="break-words font-semibold">{value}</dd></div>)}</dl>
    </section>}
    {selected && <EmployeeProgramme key={selected.id} programme={selected} employee={employee} data={data} onClose={() => setParams({ section }, { replace: true })} />}
    {params.has('programme') && !selected && <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-900">This programme is no longer available to this profile.</p>}
  </div>
}

export function EmployeeDashboard() {
  const { employeeCode } = useParams()
  const data = useStore(broadcastStore, state => state.data)
  const employee = data && employeeForCode(data.employees, employeeCode ?? '')
  if (!data || !employee) return <section className={`${card} p-4`}>
    <h1 className="text-xl font-semibold">Employee profile unavailable</h1>
    <p className="my-3 text-sm text-neutral-700">Choose an active employee profile to continue.</p>
    <Link className="font-semibold text-red-800 underline" to="/employee">Return to employee profiles</Link>
  </section>
  return <PersonalWorkspace key={employee.id} data={data} employee={employee} />
}
