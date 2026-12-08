import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useStore } from 'zustand'
import type { BroadcastData, Employee, Programme } from '../../domain/models'
import { formatBroadcastTime } from '../../shared/time'
import { EmptyState } from '../../shared/ui/EmptyState'
import { useChannelData } from '../../state/channelData'
import { useChannelPreference } from '../../state/channelPreference'
import { broadcastStore } from '../../state/browserStore'
import { ActivityTimeline } from '../admin/ActivityTimeline'
import { notificationsFor } from '../notifications/recipients'
import { Field } from '../overall/OverallUI'
import { card, field } from '../overall/uiHelpers'
import { roleLabels } from '../overall/operations'
import { shootingProgress } from '../production/progress'
import { employeeForCode } from '../production/workflow'
import { EmployeeAvatar } from './EmployeeAvatar'
import { EmployeeProgramme } from './EmployeeProgramme'
import { filterPersonal, markPersonalRead, personalTasks, programmesFor, responsibility, workStatus } from './personal'

const messageTitles: Record<string, string> = {
  'New programme assignment': 'You have a new programme.',
  'Programme reassigned': 'You have a new programme.',
  'Programme assignment removed': 'This programme is no longer assigned to you.',
  'Editing ready': 'Shooting is finished. You can start editing.',
  'Producer preview required': 'Your video is ready to check.',
  'Corrections requested': 'The producer has requested changes.',
  'Programme approved': 'The video is approved.',
  'Social media handover completed': 'Your video is ready for social media.',
  'Social media upload completed': 'The video was posted.',
}

function ProgrammeCards({ programmes, employee, link }: {
  programmes: Programme[]; employee: Employee; link: (id: string) => string
}) {
  if (!programmes.length) return <EmptyState title="No matching assigned programmes" />
  return <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">{programmes.map(programme => {
    const shoots = shootingProgress(programme)
    const ready = workStatus(programme, employee) === 'todo'
    const scheduled = programme.shootings.filter(item => !item.completedAt)
      .sort((first, second) => first.scheduledAt.localeCompare(second.scheduledAt))[0]
    return <li key={programme.id} className={card}>
      <Link className="block h-full space-y-2 p-4 hover:bg-red-50/40 focus-visible:outline-offset-[-3px]" to={link(programme.id)}>
        <h3 className="text-base font-semibold">{programme.name}</h3>
        <p className="text-sm text-neutral-600">{programme.channel} · {programme.type}</p>
        <p className={ready ? 'font-semibold text-red-800' : 'text-sm font-medium text-neutral-700'}>{responsibility(programme, employee)}</p>
        <p className="text-sm text-neutral-600">{shoots.completed} of {shoots.planned} shoots done</p>
        {scheduled && <p className="text-sm text-neutral-600">Shoot: {formatBroadcastTime(scheduled.scheduledAt)}</p>}
        {!scheduled && programme.production.shooting.completedAt && <p className="text-sm text-neutral-600">Filming finished {formatBroadcastTime(programme.production.shooting.completedAt)}</p>}
        <span className={ready ? 'employee-action inline-flex items-center' : 'secondary-button inline-flex items-center'}>{ready ? 'Open next job' : 'View programme'}</span>
      </Link>
    </li>
  })}</ul>
}

function WorkGroups({ programmes, employee, link }: Parameters<typeof ProgrammeCards>[0]) {
  const { todo, waiting, finished } = programmes.reduce((groups, programme) => {
    groups[workStatus(programme, employee)].push(programme)
    return groups
  }, { todo: [] as Programme[], waiting: [] as Programme[], finished: [] as Programme[] })
  return <section aria-labelledby="my-work" className="space-y-4">
    <h2 id="my-work" className="text-2xl font-bold">My Work</h2>
    <section aria-labelledby="to-do">
      <h3 id="to-do" className="mb-2 text-lg font-semibold">To Do ({todo.length})</h3>
      {todo.length ? <ProgrammeCards programmes={todo} employee={employee} link={link} />
        : <div className={card}><EmptyState title="Nothing to do right now" description="Check Waiting to see what needs to happen next." /></div>}
    </section>
    {([['Waiting', waiting], ['Finished', finished]] as const).map(([label, list]) =>
      <details key={label} className={`${card} group`}>
        <summary className="cursor-pointer px-4 py-3 text-lg font-semibold focus-visible:outline-offset-[-3px]">{label} ({list.length})</summary>
        <div className="p-3 pt-0">{list.length ? <ProgrammeCards programmes={list} employee={employee} link={link} />
          : <EmptyState title={label === 'Waiting' ? 'No programmes are waiting' : 'No finished work yet'} />}</div>
      </details>)}
  </section>
}

function PersonalWorkspace({ data, employee }: { data: BroadcastData; employee: Employee }) {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [task, setTask] = useState('')
  const [status, setStatus] = useState('')
  const [notice, setNotice] = useState('')
  const section = params.get('section') ?? 'dashboard'
  const scope = useChannelPreference(state => state.scope)
  const supported = scope === 'both' || employee.channels.includes(scope)
  const programmes = programmesFor(data, employee)
  const selected = programmes.find(item => item.id === params.get('programme'))
  const visible = filterPersonal(programmes, employee, search, '', task, status)
  const tasks = programmes.flatMap(programme => personalTasks(programme, employee).map(task => ({ programme, ...task })))
  const notifications = notificationsFor(data.notifications, { kind: 'employee', employeeId: employee.id }).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const unread = notifications.filter(item => !item.readAt).length
  const history = data.activity.filter(entry => entry.actor.kind === 'employee' && entry.actor.id === employee.id)
    .sort((a, b) => a.at.localeCompare(b.at))
  const link = (id: string) => `?section=${section}&programme=${encodeURIComponent(id)}`
  const notifyRead = (id?: string) => {
    try {
      broadcastStore.commit(current => markPersonalRead(current, employee.id, new Date().toISOString(), id, new Set(notifications.map(item => item.id))))
      setNotice('')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to save the notification.')
    }
  }

  return <div className="mx-auto max-w-6xl space-y-5">
    <header className={`${card} flex flex-wrap items-center gap-3 p-4`}>
      <EmployeeAvatar key={employee.avatarUrl} employee={employee} large />
      <div className="min-w-0 flex-1"><h1 className="break-words text-2xl font-semibold">{employee.name}</h1>
        <p className="text-base font-medium text-neutral-700">{roleLabels[employee.role]}</p>
        <p className="text-sm text-neutral-600">{employee.channels.join(' · ')}</p>
      </div>
    </header>

    {!supported && <p className="rounded-lg border border-neutral-200 bg-white p-4 text-sm text-neutral-700">This profile has no work for {scope}. Choose a channel listed in the profile to see assigned programmes.</p>}
    {section === 'dashboard' && <>
      <dl className="grid grid-cols-3 gap-2">{[
        ['My Programmes', programmes.length], ['Work To Do', tasks.filter(task => !task.done).length],
        ['Work Finished', tasks.filter(task => task.done).length],
      ].map(([label, count]) => <div key={label} className={`${card} p-3 sm:p-4`}><dt className="text-xs font-semibold text-neutral-700 sm:text-sm">{label}</dt>
        <dd className="mt-1 text-xl font-semibold">{count}</dd></div>)}</dl>
      {employee.role === 'socialMedia' && <a href="#to-do" className="secondary-button inline-flex items-center">View Ready Programmes</a>}
      <WorkGroups programmes={programmes} employee={employee} link={link} />
    </>}
    {(section === 'programmes' || section === 'tasks') && <>
      <h2 className="section-title">My programmes</h2>
      <div className={`${card} grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-4`}>
        <Field label="Search assigned programmes"><input type="search" className={field} value={search} onChange={event => setSearch(event.target.value)} placeholder="Programme name or ID" /></Field>
        <Field label="My task status"><select aria-label="Personal task filter" className={field} value={task} onChange={event => setTask(event.target.value)}>
          <option value="">All tasks</option><option value="pending">Pending tasks</option><option value="completed">Completed tasks</option></select></Field>
        <Field label="Programme status"><select aria-label="Production status filter" className={field} value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">All statuses</option><option value="active">Active</option><option value="completed">Completed</option></select></Field>
      </div>
      <WorkGroups programmes={visible} employee={employee} link={link} />
    </>}
    {section === 'notifications' && <section className={card} aria-label="Personal messages">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 p-4">
        <h2 className="section-title">Messages · {unread} unread</h2>
        {unread > 0 && <button className="secondary-button" onClick={() => notifyRead()}>Mark all as read</button>}
      </div>
      {notice && <p role="alert" className="p-4 text-sm text-red-900">{notice}</p>}
      {notifications.length ? <ul className="divide-y divide-neutral-200">{notifications.map(item => <li key={item.id} className="space-y-2 p-4 text-sm">
        <p className="text-base font-semibold">{messageTitles[item.title] ?? item.title}{!item.readAt && <span className="ml-2 text-xs text-red-800">Unread</span>}</p>
        <p className="break-words">{data.programmes.find(programme => programme.id === item.programmeId)?.name ?? item.message}</p>
        {item.title === 'Corrections requested' && <p className="break-words">{item.message.split(' · ').slice(1).join(' · ')}</p>}<p className="text-xs text-neutral-600">{formatBroadcastTime(item.createdAt)}</p>
        <div className="flex flex-wrap items-center gap-3">
          {programmes.some(programme => programme.id === item.programmeId) && <Link className="font-semibold text-red-800 underline" to={link(item.programmeId)}>Open programme</Link>}
          {!item.readAt && <button className="secondary-button" onClick={() => notifyRead(item.id)}>Mark as read</button>}
        </div>
      </li>)}</ul> : <EmptyState title="No messages yet" />}
    </section>}
    {(section === 'activity' || section === 'profile') && <section className={`${card} space-y-4 p-4`}><h2 className="text-base font-semibold">Past work</h2>
      <ActivityTimeline entries={history} employees={data.employees} />
    </section>}
    {section === 'profile' && <section className={`${card} space-y-3 p-4`}><h2 className="text-lg font-semibold">My profile</h2>
      <dl className="grid grid-cols-2 gap-4 text-sm">{[
        ['Name', employee.name], ['Permanent code', employee.code], ['Designation', employee.designation],
        ['Role', roleLabels[employee.role]], ['Channels', employee.channels.join(' · ')], ['Contact', employee.contact || 'None'],
      ].map(([label, value]) => <div key={label}><dt className="text-neutral-600">{label}</dt><dd className="break-words font-semibold">{value}</dd></div>)}</dl>
      <Link className="secondary-button inline-flex items-center" to="/employee">Switch demo profile</Link>
    </section>}
    {selected && <EmployeeProgramme key={selected.id} programme={selected} employee={employee} data={data} onClose={() => setParams({ section }, { replace: true })} />}
    {params.has('programme') && !selected && <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-900">This programme is no longer available to this profile.</p>}
  </div>
}

export function EmployeeDashboard() {
  const { employeeCode } = useParams()
  const workspace = useStore(broadcastStore, state => state.data)
  const data = useChannelData()
  const employee = workspace && employeeForCode(workspace.employees, employeeCode ?? '')
  if (!data || !employee) return <section className={`${card} p-4`}>
    <h1 className="text-xl font-semibold">Employee profile unavailable</h1>
    <p className="my-3 text-sm text-neutral-700">Choose a different profile to continue.</p>
    <Link className="font-semibold text-red-800 underline" to="/employee">Return to employee profiles</Link>
  </section>
  return <PersonalWorkspace key={employee.id} data={data} employee={employee} />
}
