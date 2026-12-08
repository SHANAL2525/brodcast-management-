import { UserRound, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { channels, type Channel, type Employee, type EmployeeRole } from '../../domain/models'
import { formatBroadcastTime } from '../../shared/time'
import { EmptyState } from '../../shared/ui/EmptyState'
import { SlideOver } from '../../shared/ui/SlideOver'
import { broadcastStore } from '../../state/browserStore'
import { ActivityTimeline } from '../admin/ActivityTimeline'
import { personalTasks } from '../employees/personal'
import { assignedProgrammes } from '../programmes/assignments'
import { Field, OverallAction, OverallForm, OverallHeading } from './OverallUI'
import { card, field, value } from './uiHelpers'
import { useOverallAction } from './useOverallAction'
import { ActionLink, Badge, ChoiceBar, Stat } from './ManagementUI'
import { employeeRoles, roleLabels, saveEmployee } from './operations'

const roleTone = { producer: 'blue', editor: 'purple', socialMedia: 'teal' } as const
const roleTabs = [['', 'All Employees'], ['producer', 'Producers'], ['editor', 'Editors'], ['socialMedia', 'Social Media']] as const
const views = [['cards', 'Cards'], ['list', 'List']] as const

function Avatar({ employee }: { employee: Employee }) {
  const [failed, setFailed] = useState(false)
  const initials = employee.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
  return <span className="inline-grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-neutral-100 text-sm font-bold text-neutral-800" aria-hidden="true">
    {employee.avatarUrl && !failed ? <img className="size-full object-cover" src={employee.avatarUrl} referrerPolicy="no-referrer" alt="" onError={() => setFailed(true)} /> : initials}
  </span>
}

export function EmployeesPage() {
  const data = useStore(broadcastStore, state => state.data)
  const modal = useOverallAction()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<(typeof roleTabs)[number][0]>('')
  const [view, setView] = useState<'cards' | 'list'>('cards')
  const [channel, setChannel] = useState('')
  const [status, setStatus] = useState('')
  if (!data) return <EmptyState title="Employee data unavailable" />
  const selected = data.employees.find(item => item.id === modal.entryId)
  const list = data.employees.filter(employee =>
    `${employee.name} ${employee.code} ${employee.designation}`.toLowerCase().includes(search.trim().toLowerCase())
    && (!role || employee.role === role) && (!channel || employee.channels.some(item => item === channel))
    && (!status || employee.active === (status === 'active')),
  )
  const workload = (employee: Employee) => {
    const assignments = assignedProgrammes(data.programmes, employee.id)
    const tasks = assignments.flatMap(programme => personalTasks(programme, employee))
    return { assignments, pending: tasks.filter(task => !task.done).length, finished: tasks.filter(task => task.done).length }
  }
  const selectedWork = selected ? workload(selected) : undefined
  return <>
    <OverallHeading title="Employees" description="Find people, check their work, and manage profiles." action={<OverallAction to="?action=new">Add Employee</OverallAction>} />
    <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 2xl:grid-cols-5">
      <Stat label="Total employees" value={data.employees.length} icon={<Users size={17} aria-hidden="true" />} />
      {employeeRoles.map(key => <Stat key={key} label={roleTabs.find(([role]) => role === key)?.[1] ?? roleLabels[key]} value={data.employees.filter(employee => employee.role === key).length} />)}
      <Stat label="Active employees" value={data.employees.filter(employee => employee.active).length} icon={<UserRound size={17} aria-hidden="true" />} />
    </div>
    <section className="min-w-0 space-y-4" aria-label="Employee directory">
      <div className="flex flex-wrap justify-between gap-2"><ChoiceBar label="Filter by role" selected={role} choose={setRole} choices={roleTabs} />
        <ChoiceBar label="Directory view" selected={view} choose={setView} choices={views} /></div>
      <div className="grid gap-3 rounded-xl border border-neutral-200 bg-white p-3 sm:grid-cols-3">
        <Field label="Search employees"><input className={field} type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Name, code or designation" /></Field>
        <Field label="Television channel"><select aria-label="Filter by channel" className={field} value={channel} onChange={event => setChannel(event.target.value)}>
          <option value="">All channels</option>{channels.map(item => <option key={item}>{item}</option>)}
        </select></Field>
        <Field label="Status"><select aria-label="Filter by active status" className={field} value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
        </select></Field>
      </div>
      {view === 'cards' && list.length > 0 && <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {list.map(employee => {
          const work = workload(employee)
          return <li key={employee.id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
            <div className="flex min-w-0 items-start gap-3">
              <Avatar key={employee.avatarUrl} employee={employee} />
              <div className="min-w-0 flex-1"><Link className="break-words text-lg font-bold hover:text-red-800" to={`?action=view&id=${employee.id}`}>{employee.name}</Link>
                <p className="text-sm text-neutral-600">{employee.code} · {employee.designation}</p></div>
            </div>
            <div className="flex flex-wrap gap-1.5"><Badge tone={roleTone[employee.role]}>{roleLabels[employee.role]}</Badge><Badge tone={employee.active ? 'green' : 'neutral'}>{employee.active ? 'Active' : 'Inactive'}</Badge></div>
            <p className="text-sm text-neutral-700">{employee.channels.join(' · ')}</p>
            <p className="rounded-lg bg-neutral-50 p-2.5 text-sm text-neutral-700"><strong>{work.assignments.length}</strong> programmes · <strong>{work.pending}</strong> tasks left</p>
            <div className="mt-auto flex flex-wrap gap-2"><ActionLink to={`?action=view&id=${employee.id}`}>View Employee</ActionLink><ActionLink to={`?action=edit&id=${employee.id}`}>Edit Profile</ActionLink></div>
          </li>
        })}
      </ul>}
      {view === 'list' && list.length > 0 && <div className={`${card} relative overflow-auto focus-visible:outline-offset-[-2px]`} role="region" aria-label="Employee table" tabIndex={0}><table className="overall-table">
        <thead><tr><th>Employee</th><th>Role</th><th>Channels</th><th>Status</th><th>Assignments</th><th>Actions</th></tr></thead>
        <tbody>{list.map(employee => <tr key={employee.id}>
          <th scope="row"><Link className="flex items-center gap-2 hover:text-red-800" to={`?action=view&id=${employee.id}`}>
            <Avatar key={employee.avatarUrl} employee={employee} /><span>{employee.name}<small className="block font-normal text-neutral-600">{employee.code} · {employee.designation}</small></span>
          </Link></th>
          <td>{roleLabels[employee.role]}</td><td>{employee.channels.join(', ')}</td><td>{employee.active ? 'Active' : 'Inactive'}</td>
          <td>{assignedProgrammes(data.programmes, employee.id).length}</td>
          <td><Link className="font-semibold text-red-800 underline" to={`?action=edit&id=${employee.id}`}>Edit<span className="sr-only"> {employee.name}</span></Link></td>
        </tr>)}</tbody>
      </table></div>}
      {list.length === 0 && <EmptyState title="No matching employees" description="Adjust the filters or add an employee." />}
    </section>
    {modal.action === 'view' && selected && selectedWork && <SlideOver title={selected.name} subtitle={selected.code} onClose={modal.close} wide>
      <div className="space-y-4 overflow-auto p-5">
        <Avatar key={selected.avatarUrl} employee={selected} />
        <dl className="grid grid-cols-2 gap-4 text-sm">
          {[
            ['Designation', selected.designation], ['Role', roleLabels[selected.role]], ['Channels', selected.channels.join(', ')],
            ['Status', selected.active ? 'Active' : 'Inactive'], ['Contact', selected.contact || 'None'], ['Created', formatBroadcastTime(selected.createdAt)],
          ].map(([label, text]) => <div key={label}><dt className="text-neutral-600">{label}</dt><dd className="break-words font-semibold">{text}</dd></div>)}
        </dl>
        <div className="flex flex-wrap gap-2"><Badge tone={roleTone[selected.role]}>{roleLabels[selected.role]}</Badge><Badge tone={selected.active ? 'green' : 'neutral'}>{selected.active ? 'Active' : 'Inactive'}</Badge></div>
        <div className="grid grid-cols-3 gap-2"><Stat label="Programmes" value={selectedWork.assignments.length} /><Stat label="To do" value={selectedWork.pending} /><Stat label="Finished" value={selectedWork.finished} /></div>
        <ActionLink to={`?action=edit&id=${selected.id}`}>Edit Profile or Status</ActionLink>
        <h3 className="text-base font-bold">Assigned programmes</h3>
        <ul className="space-y-2 text-sm">{selectedWork.assignments.map(programme =>
          <li key={programme.id}><Link className="text-red-800 underline" to={`/overall/programmes?action=view&id=${programme.id}`}>{programme.name}</Link> · {programme.channel}</li>,
        )}</ul>
        {!selectedWork.assignments.length && <p className="text-sm text-neutral-600">No assigned programmes.</p>}
        <h3 className="text-base font-bold">Recent work and profile activity</h3>
        <ActivityTimeline employees={data.employees} entries={data.activity.filter(item => (item.entity.type === 'employee' && item.entity.id === selected.id) || (item.actor.kind === 'employee' && item.actor.id === selected.id)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12)} />
      </div>
    </SlideOver>}
    {(modal.action === 'new' || (modal.action === 'edit' && selected)) && <OverallForm
      key={selected?.id ?? 'new'} title={selected ? 'Edit employee' : 'Add employee'} onClose={modal.close}
      submitLabel={selected ? 'Save employee' : 'Create employee'}
      onSave={fields => broadcastStore.commit(current => saveEmployee(current, {
        name: value(fields, 'name'), designation: value(fields, 'designation'), role: value(fields, 'role') as EmployeeRole,
        channels: fields.getAll('channel') as Channel[], avatarUrl: value(fields, 'avatar'), contact: value(fields, 'contact'),
        active: fields.has('active'),
      }, new Date().toISOString(), selected?.id))}>
      {selected && <p className="text-sm text-neutral-600">Permanent employee code <strong>{selected.code}</strong></p>}
      <Field label="Full name"><input className={field} name="name" required maxLength={120} defaultValue={selected?.name} /></Field>
      <Field label="Designation"><input className={field} name="designation" required maxLength={120} defaultValue={selected?.designation} /></Field>
      <Field label="Role"><select aria-label="Role" className={field} name="role" defaultValue={selected?.role ?? 'producer'}>
        {employeeRoles.map(item => <option key={item} value={item}>{roleLabels[item]}</option>)}
      </select></Field>
      <fieldset className="space-y-2 rounded border border-neutral-200 p-3">
        <legend className="px-1 text-sm font-semibold">Television channels</legend>
        {channels.map(item => <label className="flex gap-2 text-sm" key={item}>
          <input name="channel" type="checkbox" value={item} defaultChecked={selected?.channels.includes(item) ?? false} />{item}
        </label>)}
      </fieldset>
      <details className="space-y-2 rounded-lg border border-neutral-200 p-3"><summary className="cursor-pointer font-semibold">Photo and contact (optional)</summary>
      <Field label="Avatar URL (optional)"><input className={field} name="avatar" type="url" defaultValue={selected?.avatarUrl} /></Field>
      <Field label="Contact information (optional)"><input className={field} name="contact" maxLength={160} defaultValue={selected?.contact} /></Field>
      </details>
      <label className="flex gap-2 text-sm"><input name="active" type="checkbox" defaultChecked={selected?.active ?? true} />Active employee</label>
      {selected && <p className="text-xs text-neutral-600">Inactive employees keep their code and existing assignments and are excluded from new assignments.</p>}
    </OverallForm>}
  </>
}
