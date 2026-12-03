import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { channels, type BroadcastData, type Channel, type EmployeeRole, type Programme } from '../../domain/models'
import { ProgrammeDetailDrawer } from '../admin/ProgrammeDetailDrawer'
import { EmptyState } from '../../shared/ui/EmptyState'
import { broadcastStore } from '../../state/browserStore'
import { productionComplete, shootingProgress } from '../production/progress'
import { card, field, Field, OverallAction, OverallForm, OverallHeading, useOverallAction, value } from './OverallUI'
import { colomboInstant, minorUnits } from './format'
import { employeeRoles, productionLocked, roleLabels, saveProgramme } from './operations'

function AssignmentField({ role, channel, data, initial }: {
  role: EmployeeRole; channel: Channel; data: BroadcastData; initial?: string
}) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(initial ?? '')
  const label = roleLabels[role]
  const options = data.employees.filter(employee => employee.id === selected || (
    employee.active && employee.role === role && employee.channels.includes(channel)
    && `${employee.name} ${employee.code}`.toLowerCase().includes(query.trim().toLowerCase())
  ))
  return <div className="grid gap-2 rounded border border-neutral-200 p-3 sm:grid-cols-2">
    <Field label={`Search ${label}`}><input className={field} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Name or employee code" /></Field>
    <Field label={label}><select className={field} aria-label={label} required name={role} value={selected}
      onChange={event => setSelected(event.target.value)}>
      <option value="">Choose employee</option>
      {options.map(employee => <option key={employee.id} value={employee.id}>
        {employee.name} · {employee.code}{employee.active ? '' : ' (inactive)'}
      </option>)}
    </select></Field>
  </div>
}

function ProgrammeForm({ data, programme, close }: { data: BroadcastData; programme?: Programme; close: () => void }) {
  const [channel, setChannel] = useState<Channel>(programme?.channel ?? channels[0])
  const [paid, setPaid] = useState(programme?.payment.type === 'paid')
  const [shootingCount, setShootingCount] = useState('1')
  const count = Number(shootingCount)
  const shootings = Number.isInteger(count) && count >= 1 && count <= 100 ? count : 0
  const locked = programme && productionLocked(programme)
  const payment = programme?.payment.type === 'paid' ? programme.payment : undefined

  return <OverallForm title={programme ? 'Edit programme' : 'Create programme'} onClose={close}
    submitLabel={programme ? 'Save programme' : 'Create programme'} onSave={fields => {
      const initialSchedule = programme ? [] : Array.from({ length: shootings }, (_, index) => ({
        scheduledAt: colomboInstant(value(fields, `scheduled-${index}`)),
        location: value(fields, `location-${index}`),
      }))
      broadcastStore.commit(current => saveProgramme(current, {
        name: value(fields, 'name'), channel, type: value(fields, 'type') as Programme['type'], notes: value(fields, 'notes'),
        team: locked && programme ? {
          producer: programme.assignments.producer.employeeId, editor: programme.assignments.editor.employeeId,
          socialMedia: programme.assignments.socialMedia.employeeId,
        } : { producer: value(fields, 'producer'), editor: value(fields, 'editor'), socialMedia: value(fields, 'socialMedia') },
        payment: paid ? { type: 'paid', agreedMinor: minorUnits(value(fields, 'amount')), dueDate: value(fields, 'due') } : { type: 'nonPaid' },
      }, new Date().toISOString(), programme?.id, initialSchedule))
    }}>
    {programme && <p className="text-xs font-semibold text-neutral-600 break-all">{programme.id}</p>}
    <Field label="Programme name"><input className={field} name="name" required maxLength={150} defaultValue={programme?.name} /></Field>
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Television channel"><select className={field} aria-label="Television channel" disabled={locked} value={channel} onChange={event => setChannel(event.target.value as Channel)}>
        {channels.map(item => <option key={item}>{item}</option>)}
      </select></Field>
      <Field label="Programme type"><select className={field} aria-label="Programme type" name="type" defaultValue={programme?.type}>
        <option>Indoor</option><option>Outdoor</option>
      </select></Field>
    </div>
    <h3 className="section-title">Production team</h3>
    {locked && programme ? <ul className="space-y-1 rounded border border-neutral-200 p-3 text-sm">
      {employeeRoles.map(role => <li key={role}>{roleLabels[role]} · {data.employees.find(item => item.id === programme.assignments[role].employeeId)?.name ?? 'Unavailable'}</li>)}
      <li className="pt-1 text-xs text-neutral-600">Assignments and channel are locked after approval or distribution.</li>
    </ul> : employeeRoles.map(role => <AssignmentField key={`${role}:${channel}`} role={role} channel={channel} data={data}
      initial={programme?.channel === channel ? programme.assignments[role].employeeId : undefined} />)}
    {!programme && <fieldset className="space-y-3 rounded border border-neutral-200 p-3">
      <legend className="px-1 text-sm font-semibold">Shooting schedule</legend>
      <Field label="Total planned shootings"><input type="number" min="1" max="100" step="1" required className={field} value={shootingCount}
        onChange={event => setShootingCount(event.target.value)} /></Field>
      {Array.from({ length: shootings }, (_, index) => <div className="grid gap-3 sm:grid-cols-2" key={index}>
        <Field label={`Shooting ${index + 1} (Sri Lanka time)`}><input type="datetime-local" name={`scheduled-${index}`} className={field} required /></Field>
        <Field label={`Location ${index + 1} (optional)`}><input name={`location-${index}`} className={field} /></Field>
      </div>)}
    </fieldset>}
    <Field label="Payment type"><select className={field} aria-label="Payment type" value={paid ? 'paid' : 'nonPaid'} onChange={event => setPaid(event.target.value === 'paid')}>
      <option value="nonPaid">Non-paid</option><option value="paid">Paid</option>
    </select></Field>
    {paid && <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Agreed amount (LKR)"><input name="amount" inputMode="decimal" className={field} required defaultValue={payment ? payment.agreedMinor / 100 : undefined} /></Field>
      <Field label="Payment due date"><input name="due" type="date" className={field} required defaultValue={payment?.dueDate} /></Field>
    </div>}
    <Field label="Notes (optional)"><textarea name="notes" className={field} rows={3} defaultValue={programme?.notes} /></Field>
  </OverallForm>
}

export function ProgrammesPage() {
  const data = useStore(broadcastStore, state => state.data)
  const modal = useOverallAction()
  const [search, setSearch] = useState('')
  if (!data) return <EmptyState title="Programme data unavailable" />
  const selected = data.programmes.find(item => item.id === modal.entryId)
  const programmes = data.programmes.filter(item => `${item.name} ${item.id} ${item.channel}`.toLowerCase().includes(search.trim().toLowerCase()))
  return <>
    <OverallHeading title="Programmes" action={<OverallAction to="?action=new">Create Programme</OverallAction>} />
    <section className={card}>
      <div className="border-b border-neutral-200 p-4 sm:max-w-sm"><Field label="Search programmes">
        <input type="search" value={search} className={field} onChange={event => setSearch(event.target.value)} placeholder="Name, ID or channel" />
      </Field></div>
      {programmes.length ? <div className="relative overflow-auto focus-visible:outline-offset-[-2px]" role="region" aria-label="Programme table" tabIndex={0}><table className="overall-table">
        <thead><tr><th>Programme</th><th>Channel</th><th>Type</th><th>Shooting</th><th>Production</th><th>Actions</th></tr></thead>
        <tbody>{programmes.map(programme => {
          const shooting = shootingProgress(programme)
          return <tr key={programme.id}>
            <th scope="row"><Link className="hover:text-red-800" to={`?action=view&id=${programme.id}`}>{programme.name}</Link><small className="block max-w-52 truncate font-normal text-neutral-600" title={programme.id}>{programme.id}</small></th>
            <td>{programme.channel}</td><td>{programme.type}</td><td>{shooting.completed}/{shooting.planned}</td>
            <td>{productionComplete(programme) ? 'Completed' : 'Active'}</td>
            <td className="space-x-3 whitespace-nowrap">
              <Link className="font-semibold text-red-800 underline" to={`?action=edit&id=${programme.id}`}>Edit<span className="sr-only"> {programme.name}</span></Link>
              <Link className="font-semibold text-red-800 underline" to={`/overall/shooting?action=new&programme=${programme.id}`}>Schedule</Link>
              <Link className="font-semibold text-red-800 underline" to={`/overall/payments?action=view&programme=${programme.id}`}>Payments</Link>
            </td>
          </tr>
        })}</tbody>
      </table></div> : <EmptyState title="No matching programmes" />}
    </section>
    {modal.action === 'view' && selected && <ProgrammeDetailDrawer programme={selected} data={data} now={new Date().toISOString()} onClose={modal.close} />}
    {(modal.action === 'new' || (modal.action === 'edit' && selected)) &&
      <ProgrammeForm key={selected?.id ?? 'new'} data={data} programme={selected} close={modal.close} />}
  </>
}
