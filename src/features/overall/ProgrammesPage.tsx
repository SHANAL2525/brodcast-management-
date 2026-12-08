import { useState } from 'react'
import { Check, Circle, TriangleAlert } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useStore } from 'zustand'
import { channels, stages, type BroadcastData, type Channel, type EmployeeRole, type Programme } from '../../domain/models'
import { ActivityTimeline } from '../admin/ActivityTimeline'
import { stageComplete } from '../admin/monitoring'
import { readyActions, responsibility } from '../employees/personal'
import { paymentBalance } from '../payments/balance'
import { stageLabels } from '../production/stageLabels'
import { useCurrentInstant } from '../../shared/useCurrentInstant'
import { ProgrammeDetailDrawer } from '../admin/ProgrammeDetailDrawer'
import { EmptyState } from '../../shared/ui/EmptyState'
import { broadcastStore } from '../../state/browserStore'
import { productionComplete, shootingProgress } from '../production/progress'
import { Field, OverallAction, OverallForm, OverallHeading } from './OverallUI'
import { card, field, value } from './uiHelpers'
import { useOverallAction } from './useOverallAction'
import { colomboInstant, minorUnits } from './format'
import { ActionLink, Badge, ChoiceBar } from './ManagementUI'
import { paymentChoices } from './paymentPresentation'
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

  return <OverallForm title={programme ? 'Edit programme' : 'Add Programme'} onClose={close}
    submitLabel={programme ? 'Save programme' : 'Add Programme'} onSave={fields => {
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
    <details open className="rounded-lg border border-neutral-200 p-3">
      <summary className="mb-3 cursor-pointer font-semibold">1. Programme details</summary>
    <Field label="Programme name"><input className={field} name="name" required maxLength={150} defaultValue={programme?.name} /></Field>
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Television channel"><select className={field} aria-label="Television channel" disabled={locked} value={channel} onChange={event => setChannel(event.target.value as Channel)}>
        {channels.map(item => <option key={item}>{item}</option>)}
      </select></Field>
      <Field label="Programme type"><select className={field} aria-label="Programme type" name="type" defaultValue={programme?.type}>
        <option>Indoor</option><option>Outdoor</option>
      </select></Field>
    </div>
    </details>
    <details className="rounded-lg border border-neutral-200 p-3">
      <summary className="mb-2 cursor-pointer font-semibold">2. Choose the team</summary>
      <p className="mb-2 text-sm text-neutral-600">Pick one person for each role. The list shows staff for this channel.</p>
    {locked && programme ? <ul className="space-y-1 rounded border border-neutral-200 p-3 text-sm">
      {employeeRoles.map(role => <li key={role}>{roleLabels[role]} · {data.employees.find(item => item.id === programme.assignments[role].employeeId)?.name ?? 'Unavailable'}</li>)}
      <li className="pt-1 text-xs text-neutral-600">Assignments and channel are locked after approval or distribution.</li>
    </ul> : employeeRoles.map(role => <AssignmentField key={`${role}:${channel}`} role={role} channel={channel} data={data}
      initial={programme?.channel === channel ? programme.assignments[role].employeeId : undefined} />)}
    </details>
    {!programme && <details className="space-y-3 rounded-lg border border-neutral-200 p-3">
      <summary className="cursor-pointer font-semibold">3. Plan the shoots</summary>
      <Field label="How many shoots?"><input type="number" min="1" max="100" step="1" required className={field} value={shootingCount}
        onChange={event => setShootingCount(event.target.value)} /></Field>
      {Array.from({ length: shootings }, (_, index) => <div className="grid gap-3 sm:grid-cols-2" key={index}>
        <Field label={`Shooting ${index + 1} (Sri Lanka time)`}><input type="datetime-local" name={`scheduled-${index}`} className={field} required /></Field>
        <Field label={`Location ${index + 1} (optional)`}><input name={`location-${index}`} className={field} /></Field>
      </div>)}
    </details>}
    <details className="space-y-3 rounded-lg border border-neutral-200 p-3">
      <summary className="cursor-pointer font-semibold">{programme ? '3' : '4'}. Payment and notes</summary>
    <Field label="Will this programme be paid?"><select className={field} aria-label="Payment type" value={paid ? 'paid' : 'nonPaid'} onChange={event => setPaid(event.target.value === 'paid')}>
      <option value="nonPaid">No</option><option value="paid">Yes</option>
    </select></Field>
    {paid && <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Agreed amount (LKR)"><input name="amount" inputMode="decimal" className={field} required defaultValue={payment ? payment.agreedMinor / 100 : undefined} /></Field>
      <Field label="Payment due date"><input name="due" type="date" className={field} required defaultValue={payment?.dueDate} /></Field>
    </div>}
    <Field label="Notes (optional)"><textarea name="notes" className={field} rows={3} defaultValue={programme?.notes} /></Field>
    </details>
  </OverallForm>
}

const programmeStatuses = [['', 'All programmes'], ['active', 'In progress'], ['complete', 'Finished']] as const
const views = [['cards', 'Cards'], ['table', 'Table']] as const
const shortLabels = { shooting: 'Shooting', editing: 'Editing', preview: 'Video check', approval: 'Approval',
  telecastHandover: 'Sent to TV', socialHandover: 'Sent to social', socialUpload: 'Uploaded' } as const

function ProgrammeCard({ programme, data, now }: { programme: Programme; data: BroadcastData; now: string }) {
  const progress = shootingProgress(programme)
  const complete = productionComplete(programme)
  const balance = paymentBalance(programme, data.payments, now)
  const team = employeeRoles.map(role => ({ role, employee: data.employees.find(item => item.id === programme.assignments[role].employeeId) }))
  const actionable = team.flatMap(({ employee }) => employee && readyActions(programme, employee).length ? [responsibility(programme, employee)] : [])
  const firstOpen = stages.find(stage => !stageComplete(programme, stage))
  return <li className="flex min-w-0 flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <Link className="break-words text-lg font-bold hover:text-red-800" to={`?action=view&id=${programme.id}`}>{programme.name}</Link>
      <Badge>{complete ? 'Finished' : 'In progress'}</Badge>
    </div>
    <div className="flex flex-wrap items-center gap-2"><Badge tone={programme.channel === 'APLUS TV' ? 'blue' : 'purple'}>{programme.channel}</Badge><Badge>{programme.type}</Badge>
      <span className="text-sm font-semibold text-neutral-700">{progress.completed} of {progress.planned} shoots done</span></div>
    <ul className="flex flex-wrap gap-1.5" aria-label="Production stages">{stages.map(stage => {
      const done = stageComplete(programme, stage)
      const Icon = done ? Check : Circle
      return <li key={stage} className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold ${done ? 'border-red-700 bg-red-700 text-white' : 'border-neutral-300 bg-white text-neutral-700'}`}
        aria-label={`${stageLabels[stage]}: ${done ? 'done' : 'not done'}`}><Icon size={13} aria-hidden="true" />{shortLabels[stage]}</li>
    })}</ul>
    <p className="rounded-lg bg-neutral-50 px-3 py-2 text-sm text-neutral-700"><strong>{complete ? 'All production work finished' : actionable.length ? 'Ready now: ' : 'Waiting for: '}</strong>
      {!complete && (actionable.length ? actionable.join(' · ') : firstOpen ? stageLabels[firstOpen] : 'the next step')}</p>
    <dl className="grid grid-cols-3 gap-2 text-sm">{team.map(({ role, employee }) => <div key={role} className="min-w-0">
      <dt className="text-xs text-neutral-600">{role === 'socialMedia' ? 'Social media' : roleLabels[role]}</dt><dd className="break-words font-medium">{employee?.name ?? 'Unavailable'}</dd>
    </div>)}</dl>
    {balance.outstandingMinor > 0 && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-900"><TriangleAlert size={16} aria-hidden="true" />{balance.status === 'overdue' ? 'Payment overdue' : 'Payment still due'}</span>}
    <div className="mt-auto flex flex-wrap gap-2"><ActionLink to={`?action=view&id=${programme.id}`}>View Programme</ActionLink><ActionLink to={`?action=edit&id=${programme.id}`}>Edit Programme</ActionLink></div>
  </li>
}

export function ProgrammesPage() {
  const data = useStore(broadcastStore, state => state.data)
  const modal = useOverallAction()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<(typeof programmeStatuses)[number][0]>('')
  const [view, setView] = useState<'cards' | 'table'>('cards')
  const [channel, setChannel] = useState('')
  const [type, setType] = useState('')
  const [payment, setPayment] = useState('')
  const [params] = useSearchParams()
  const now = useCurrentInstant()
  if (!data) return <EmptyState title="Programme data unavailable" />
  const selected = data.programmes.find(item => item.id === modal.entryId)
  const programmes = data.programmes.filter(item => `${item.name} ${item.id} ${item.channel}`.toLowerCase().includes(search.trim().toLowerCase())
    && (!status || productionComplete(item) === (status === 'complete')) && (!channel || item.channel === channel)
    && (!type || item.type === type) && (!payment || paymentBalance(item, data.payments, now).status === payment))
  return <>
    <OverallHeading title="Programmes" description="See progress, find your team, and manage each programme." action={<OverallAction to="?action=new">Add Programme</OverallAction>} />
    {params.get('activity') === 'all' && <section className="mb-4 rounded-xl border border-neutral-200 bg-white p-4">
      <div className="mb-4 flex flex-wrap justify-between gap-2"><h2 className="text-lg font-bold">Programme activity</h2><ActionLink to="/overall/programmes">Close activity</ActionLink></div>
      <ActivityTimeline employees={data.employees} entries={data.activity.filter(item => item.entity.type === 'programme').sort((a, b) => b.at.localeCompare(a.at))} />
    </section>}
    <section className="min-w-0 space-y-4" aria-label="Programme management">
      <div className="flex flex-wrap justify-between gap-2"><ChoiceBar label="Production status" selected={status} choose={setStatus} choices={programmeStatuses} /><ChoiceBar label="Programme view" selected={view} choose={setView} choices={views} /></div>
      <div className="grid gap-3 rounded-xl border border-neutral-200 bg-white p-3 sm:grid-cols-2 xl:grid-cols-4"><Field label="Search programmes">
        <input type="search" value={search} className={field} onChange={event => setSearch(event.target.value)} placeholder="Name, ID or channel" />
      </Field>
        <Field label="Channel"><select aria-label="Filter programmes by channel" className={field} value={channel} onChange={event => setChannel(event.target.value)}><option value="">All channels</option>{channels.map(item => <option key={item}>{item}</option>)}</select></Field>
        <Field label="Type"><select aria-label="Filter programmes by type" className={field} value={type} onChange={event => setType(event.target.value)}><option value="">Indoor and outdoor</option><option>Indoor</option><option>Outdoor</option></select></Field>
        <Field label="Payment status"><select aria-label="Filter programmes by payment status" className={field} value={payment} onChange={event => setPayment(event.target.value)}>{paymentChoices.map(([key, title]) => <option key={key} value={key}>{key ? title : 'All payment statuses'}</option>)}</select></Field>
      </div>
      {view === 'cards' && programmes.length > 0 && <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">{programmes.map(programme => <ProgrammeCard key={programme.id} programme={programme} data={data} now={now} />)}</ul>}
      {view === 'table' && programmes.length > 0 && <div className={`${card} relative overflow-auto focus-visible:outline-offset-[-2px]`} role="region" aria-label="Programme table" tabIndex={0}><table className="overall-table">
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
      </table></div>}
      {programmes.length === 0 && <EmptyState title="No matching programmes" />}
    </section>
    {modal.action === 'view' && selected && <ProgrammeDetailDrawer programme={selected} data={data} now={now} onClose={modal.close} management />}
    {(modal.action === 'new' || (modal.action === 'edit' && selected)) &&
      <ProgrammeForm key={selected?.id ?? 'new'} data={data} programme={selected} close={modal.close} />}
  </>
}
