import { Link } from 'react-router-dom'
import { useId, useRef, useState, type ReactNode } from 'react'
import { stages, type Actor, type BroadcastData, type Programme } from '../../domain/models'
import { formatBroadcastTime } from '../../shared/time'
import { EmptyState } from '../../shared/ui/EmptyState'
import { SlideOver } from '../../shared/ui/SlideOver'
import { entityHistory } from '../activity/history'
import { formatPaymentAmount as money, paymentBalance } from '../payments/balance'
import { productionComplete, shootingProgress } from '../production/progress'
import { stageLabels } from '../production/stageLabels'
import { ActivityTimeline } from './ActivityTimeline'

const adminTabs = [[0, 'Overview'], [1, 'Shooting Records'], [2, 'Production Workflow'], [3, 'Payments'], [4, 'Activity History']] as const
const managementTabs = [[0, 'Overview'], [2, 'Production progress'], [1, 'Shooting calendar and records'], [5, 'Assigned team'], [3, 'Payments'], [4, 'History']] as const
const time = (date?: string) => date ? formatBroadcastTime(date) : '—'

function DetailList({ fields }: { fields: [string, ReactNode][] }) {
  return <dl className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-md border border-neutral-200 bg-neutral-50 p-4">
    {fields.map(([label, value]) => <div key={label} className="min-w-0">
      <dt className="text-xs font-medium text-neutral-600">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold">{value}</dd>
    </div>)}
  </dl>
}

export function ProgrammeDetailDrawer({ programme, data, now, onClose, management = false }: {
  programme: Programme; data: BroadcastData; now: string; onClose: () => void; management?: boolean
}) {
  const tabs = management ? managementTabs : adminTabs
  const [activeTab, setActiveTab] = useState(0)
  const baseId = useId()
  const tabButtons = useRef<(HTMLButtonElement | null)[]>([])
  const history = entityHistory(data.activity, { type: 'programme', id: programme.id })
  const progress = shootingProgress(programme)
  const balance = paymentBalance(programme, data.payments, now)
  const transactions = data.payments.filter(payment => payment.programmeId === programme.id)
    .sort((first, second) => first.paidAt.localeCompare(second.paidAt))
  const employee = (id: string) => data.employees.find(person => person.id === id)
  const person = (id: string) => {
    const match = employee(id)
    return match ? `${match.name} · ${match.code}` : '—'
  }
  const recordedActor = (actor: Actor) => {
    const code = actor.kind === 'employee' ? actor.code ?? employee(actor.id)?.code : undefined
    return code ? `${actor.name} · ${code}` : actor.name
  }
  const teamFields: [string, ReactNode][] = [
    ['Producer', person(programme.assignments.producer.employeeId)],
    ['Editor', person(programme.assignments.editor.employeeId)],
    ['Social media', person(programme.assignments.socialMedia.employeeId)],
  ]
  const corrections = history.filter(entry => entry.action === 'Corrections requested')
  const paymentStatuses = { nonPaid: 'Non-paid', paid: 'Fully paid', overdue: 'Overdue', partial: 'Partially paid', unpaid: 'Unpaid' }

  return <SlideOver title={programme.name} subtitle={`${programme.id} · ${programme.channel} · ${programme.type}`} onClose={onClose} wide>
    <div role="tablist" aria-label="Programme details" className="flex shrink-0 gap-1 overflow-x-auto border-b border-neutral-200 px-4 sm:px-6">
      {tabs.map(([, tab], index) => <button key={tab} type="button" role="tab" id={`${baseId}-tab-${index}`}
        aria-controls={`${baseId}-panel-${index}`} aria-selected={activeTab === index} tabIndex={activeTab === index ? 0 : -1}
        ref={element => { tabButtons.current[index] = element }}
        className="whitespace-nowrap border-b-2 border-transparent px-2 py-3 text-xs font-semibold text-neutral-600 aria-selected:border-red-700 aria-selected:text-red-800 focus-visible:outline-offset-[-3px] sm:text-sm"
        onClick={() => setActiveTab(index)}
        onKeyDown={event => {
          const target = event.key === 'ArrowRight' ? (index + 1) % tabs.length
            : event.key === 'ArrowLeft' ? (index - 1 + tabs.length) % tabs.length
            : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null
          if (target === null) return
          event.preventDefault()
          setActiveTab(target)
          tabButtons.current[target]?.focus()
        }}>{tab}</button>)}
    </div>
    <div className="min-h-0 flex-1 overflow-auto">
    {tabs.map(([panel, tab], index) => <section key={tab} id={`${baseId}-panel-${index}`} role="tabpanel"
      aria-labelledby={`${baseId}-tab-${index}`} hidden={index !== activeTab}
      tabIndex={0} className="space-y-5 p-5 focus-visible:outline-offset-[-3px] sm:p-6">
    {index === activeTab && panel === 0 && <>
      <DetailList fields={[
        ['Programme', programme.name], ['Programme ID', programme.id], ['Channel', programme.channel],
        ['Type', programme.type], ['Created', time(programme.createdAt)],
        ['Production status', productionComplete(programme) ? 'Completed' : 'Active'],
      ]} />
      {!management && <><h3 className="section-title">Assigned team</h3><DetailList fields={teamFields} /></>}
      {management && <Link className="secondary-button inline-flex items-center" to={`?action=edit&id=${programme.id}`}>Edit Programme</Link>}
      {programme.notes && <p className="text-sm text-neutral-700">{programme.notes}</p>}
    </>}
    {index === activeTab && panel === 5 && <><DetailList fields={teamFields} /><Link className="secondary-button inline-flex items-center" to={`?action=edit&id=${programme.id}`}>Edit Programme</Link></>}
    {index === activeTab && panel === 1 && <>
      {management && <div className="flex flex-wrap gap-2">
        <Link className="secondary-button inline-flex items-center" to={`/overall/shooting?filterProgramme=${programme.id}`}>Open Shooting Calendar</Link>
        <Link className="secondary-button inline-flex items-center" to={`/overall/shooting?action=new&programme=${programme.id}`}>Book Shooting</Link>
      </div>}
      <DetailList fields={[[ 'Planned shootings', progress.planned ], [ 'Completed shootings', progress.completed ]]} />
      {programme.shootings.length === 0 && <EmptyState title="No shooting records" />}
      {programme.shootings.map(shooting => <div key={shooting.id} className="space-y-2">
        <h3 className="section-title">Shooting {shooting.number} <span className="ml-2 font-normal text-neutral-600">{shooting.completedAt ? 'Completed' : 'Scheduled'}</span></h3>
        <DetailList fields={[
          ['Scheduled', time(shooting.scheduledAt)], ['Actual completion', time(shooting.completedAt)],
          ['Responsible producer', shooting.completedBy ? recordedActor(shooting.completedBy) : person(shooting.producerId)],
          ['Location', shooting.location ?? '—'], ['Notes', shooting.notes ?? '—'],
          ['Completion notes', shooting.completionNotes ?? '—'], ['Recorded at', time(shooting.recordedAt)],
        ]} />
      </div>)}
    </>}
    {index === activeTab && panel === 2 && <>
      <ol className="divide-y divide-neutral-200 rounded-md border border-neutral-200">
        {stages.map(stage => {
          const record = programme.production[stage]
          const status = stage === 'shooting'
            ? (progress.done ? 'Completed' : progress.completed ? 'In progress' : 'Pending')
            : (record.status === 'completed' ? 'Completed' : record.status === 'inProgress' ? 'In progress' : 'Pending')
          return <li key={stage} className="p-3 text-sm">
            <div className="flex flex-wrap justify-between gap-x-3"><h3 className="font-semibold">{stageLabels[stage]}</h3><span>{status}</span></div>
            <p className="mt-1 text-neutral-700">{record.actor ? recordedActor(record.actor) : 'Unrecorded'}</p>
            {record.completedAt && <p className="text-xs text-neutral-600">{time(record.completedAt)}</p>}
            {record.fileReference && <p className="mt-1 text-neutral-700">File reference {record.fileReference}</p>}
            {record.publishedAt && <p className="mt-1 text-neutral-700">Published {time(record.publishedAt)}{record.platform ? ` · ${record.platform}` : ''}</p>}
            {record.urls?.map(url => <p key={url} className="break-all text-xs text-neutral-700">{url}</p>)}
            {record.notes && <p className="mt-1 text-neutral-700">{record.notes}</p>}
          </li>
        })}
      </ol>
      {corrections.length > 0 && <>
        <h3 className="section-title">Correction history</h3>
        <ActivityTimeline entries={corrections} employees={data.employees} />
      </>}
    </>}
    {index === activeTab && panel === 3 && <>
      {management && balance.outstandingMinor > 0 && <Link className="secondary-button inline-flex items-center" to={`/overall/payments?action=new&programme=${programme.id}`}>Add Payment</Link>}
      <DetailList fields={[
        ['Payment type', programme.payment.type === 'paid' ? 'Paid programme' : 'Non-paid programme'],
        ['Status', paymentStatuses[balance.status]],
        ['Agreed amount', programme.payment.type === 'paid' ? money(programme.payment.agreedMinor) : '—'],
        ['Due date', programme.payment.type === 'paid' ? programme.payment.dueDate : '—'],
        ['Received', money(balance.receivedMinor)], ['Outstanding', money(balance.outstandingMinor)],
      ]} />
      <h3 className="section-title">Transaction history</h3>
      {transactions.length === 0 && <EmptyState title="No recorded transactions" />}
      {transactions.map(payment => <DetailList key={payment.id} fields={[
        ['Amount', money(payment.amountMinor)], ['Method', payment.method],
        ['Reference', payment.reference ?? '—'], ['Paid at', time(payment.paidAt)],
        ['Recorded at', time(payment.recordedAt)], ['Recorded by', payment.recordedBy.name],
        ['Notes', payment.notes ?? '—'],
      ]} />)}
    </>}
    {index === activeTab && panel === 4 && <ActivityTimeline entries={history} employees={data.employees} />}
    </section>)}
    </div>
  </SlideOver>
}
