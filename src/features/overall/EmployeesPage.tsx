import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { channels, type Channel, type Employee, type EmployeeRole } from '../../domain/models'
import { formatBroadcastTime } from '../../shared/time'
import { EmptyState } from '../../shared/ui/EmptyState'
import { SlideOver } from '../../shared/ui/SlideOver'
import { broadcastStore } from '../../state/browserStore'
import { assignedProgrammes } from '../programmes/assignments'
import { card, field, Field, OverallAction, OverallForm, OverallHeading, useOverallAction, value } from './OverallUI'
import { employeeRoles, roleLabels, saveEmployee } from './operations'

function Avatar({ employee }: { employee: Employee }) {
  const [failed, setFailed] = useState(false)
  const initials = employee.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
  return <span className="inline-grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-red-50 text-xs font-bold text-red-800" aria-hidden="true">
    {employee.avatarUrl && !failed ? <img className="size-full object-cover" src={employee.avatarUrl} referrerPolicy="no-referrer" alt="" onError={() => setFailed(true)} /> : initials}
  </span>
}

export function EmployeesPage() {
  const data = useStore(broadcastStore, state => state.data)
  const modal = useOverallAction()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [channel, setChannel] = useState('')
  const [status, setStatus] = useState('')
  if (!data) return <EmptyState title="Employee data unavailable" />
  const selected = data.employees.find(item => item.id === modal.entryId)
  const list = data.employees.filter(employee =>
    `${employee.name} ${employee.code} ${employee.designation}`.toLowerCase().includes(search.trim().toLowerCase())
    && (!role || employee.role === role) && (!channel || employee.channels.some(item => item === channel))
    && (!status || employee.active === (status === 'active')),
  )
  return <>
    <OverallHeading title="Employees" action={<OverallAction to="?action=new">Add Employee</OverallAction>} />
    <section className={card} aria-label="Employee directory">
      <div className="grid gap-3 border-b border-neutral-200 p-4 sm:grid-cols-2 xl:grid-cols-4">
        <Field label="Search employees"><input className={field} type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Name, code or designation" /></Field>
        <Field label="Employee role"><select aria-label="Filter by role" className={field} value={role} onChange={event => setRole(event.target.value)}>
          <option value="">All roles</option>{employeeRoles.map(item => <option key={item} value={item}>{roleLabels[item]}</option>)}
        </select></Field>
        <Field label="Television channel"><select aria-label="Filter by channel" className={field} value={channel} onChange={event => setChannel(event.target.value)}>
          <option value="">All channels</option>{channels.map(item => <option key={item}>{item}</option>)}
        </select></Field>
        <Field label="Status"><select aria-label="Filter by active status" className={field} value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
        </select></Field>
      </div>
      {list.length ? <div className="relative overflow-auto focus-visible:outline-offset-[-2px]" role="region" aria-label="Employee table" tabIndex={0}><table className="overall-table">
        <thead><tr><th>Employee</th><th>Role</th><th>Channels</th><th>Status</th><th>Assignments</th><th>Actions</th></tr></thead>
        <tbody>{list.map(employee => <tr key={employee.id}>
          <th scope="row"><Link className="flex items-center gap-2 hover:text-red-800" to={`?action=view&id=${employee.id}`}>
            <Avatar key={employee.avatarUrl} employee={employee} /><span>{employee.name}<small className="block font-normal text-neutral-600">{employee.code} · {employee.designation}</small></span>
          </Link></th>
          <td>{roleLabels[employee.role]}</td><td>{employee.channels.join(', ')}</td><td>{employee.active ? 'Active' : 'Inactive'}</td>
          <td>{assignedProgrammes(data.programmes, employee.id).length}</td>
          <td><Link className="font-semibold text-red-800 underline" to={`?action=edit&id=${employee.id}`}>Edit<span className="sr-only"> {employee.name}</span></Link></td>
        </tr>)}</tbody>
      </table></div> : <EmptyState title="No matching employees" description="Adjust the filters or add an employee." />}
    </section>
    {modal.action === 'view' && selected && <SlideOver title={selected.name} subtitle={selected.code} onClose={modal.close} wide>
      <div className="space-y-4 overflow-auto p-5">
        <Avatar key={selected.avatarUrl} employee={selected} />
        <dl className="grid grid-cols-2 gap-4 text-sm">
          {[
            ['Designation', selected.designation], ['Role', roleLabels[selected.role]], ['Channels', selected.channels.join(', ')],
            ['Status', selected.active ? 'Active' : 'Inactive'], ['Contact', selected.contact || 'None'], ['Created', formatBroadcastTime(selected.createdAt)],
          ].map(([label, text]) => <div key={label}><dt className="text-neutral-600">{label}</dt><dd className="break-words font-semibold">{text}</dd></div>)}
        </dl>
        <h3 className="section-title">Assigned programmes</h3>
        <ul className="space-y-2 text-sm">{assignedProgrammes(data.programmes, selected.id).map(programme =>
          <li key={programme.id}><Link className="text-red-800 underline" to={`/overall/programmes?action=edit&id=${programme.id}`}>{programme.name}</Link> · {programme.channel}</li>,
        )}</ul>
        {!assignedProgrammes(data.programmes, selected.id).length && <p className="text-sm text-neutral-600">No assigned programmes.</p>}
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
      <Field label="Avatar URL (optional)"><input className={field} name="avatar" type="url" defaultValue={selected?.avatarUrl} /></Field>
      <Field label="Contact information (optional)"><input className={field} name="contact" maxLength={160} defaultValue={selected?.contact} /></Field>
      <label className="flex gap-2 text-sm"><input name="active" type="checkbox" defaultChecked={selected?.active ?? true} />Active employee</label>
      {selected && <p className="text-xs text-neutral-600">Inactive employees keep their code and existing assignments and are excluded from new assignments.</p>}
    </OverallForm>}
  </>
}
