import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useStore } from 'zustand'
import { broadcastDate, formatBroadcastTime } from '../../shared/time'
import { SlideOver } from '../../shared/ui/SlideOver'
import { EmptyState } from '../../shared/ui/EmptyState'
import { channels } from '../../domain/models'
import { useCurrentInstant } from '../../shared/useCurrentInstant'
import { calendarDate } from '../../shared/validation'
import { broadcastStore } from '../../state/browserStore'
import { Field, OverallAction, OverallForm, OverallHeading } from './OverallUI'
import { field, value } from './uiHelpers'
import { useOverallAction } from './useOverallAction'
import { colomboInstant, localInput } from './format'
import { ActionLink, Badge } from './ManagementUI'
import { dateTitle, scheduleEvents, shootingLabels, shootingTime, type CalendarView } from './calendar'
import { ShootingCalendar } from './ShootingCalendar'
import { productionLocked, saveShooting } from './operations'

export function ShootingPage() {
  const data = useStore(broadcastStore, state => state.data)
  const modal = useOverallAction()
  const [params] = useSearchParams()
  const now = useCurrentInstant()
  const today = broadcastDate(now)
  const requestedDate = params.get('date') ?? ''
  const [day, setDay] = useState(() => calendarDate(requestedDate) ? requestedDate : today)
  const [view, setView] = useState<CalendarView>('month')
  const [channel, setChannel] = useState('')
  const [producer, setProducer] = useState('')
  const [programmeFilter, setProgrammeFilter] = useState(params.get('filterProgramme') ?? '')
  const [status, setStatus] = useState('')
  if (!data) return <EmptyState title="Shooting data unavailable" />
  const selected = data.programmes.find(programme => programme.id === modal.programmeId)
  const editing = modal.action === 'edit' ? selected?.shootings.find(item => item.id === modal.entryId) : undefined
  const rows = scheduleEvents(data.programmes, now)
  const event = rows.find(item => item.shooting.id === modal.entryId && item.programme.id === modal.programmeId)
  const visible = rows.filter(({ programme, shooting, status: shootingStatus }) =>
    (!channel || programme.channel === channel) && (!producer || shooting.producerId === producer)
    && (!programmeFilter || programme.id === programmeFilter) && (!status || shootingStatus === status))
  const producerName = (id: string) => data.employees.find(person => person.id === id)?.name
  return <>
    <OverallHeading title="Shooting Calendar" description="See when each shoot is planned and who is responsible." action={<OverallAction to={`?action=new&date=${day}`}>Book Shooting</OverallAction>} />
    <div className="mb-4 grid grid-cols-2 gap-2.5 rounded-xl border border-neutral-200 bg-white p-3 xl:grid-cols-4">
      <Field label="Channel"><select aria-label="Filter calendar by channel" className={field} value={channel} onChange={event => setChannel(event.target.value)}><option value="">All channels</option>{channels.map(item => <option key={item}>{item}</option>)}</select></Field>
      <Field label="Producer"><select aria-label="Filter calendar by producer" className={field} value={producer} onChange={event => setProducer(event.target.value)}><option value="">All producers</option>{data.employees.filter(person => person.role === 'producer' || rows.some(event => event.shooting.producerId === person.id)).map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></Field>
      <Field label="Programme"><select aria-label="Filter calendar by programme" className={field} value={programmeFilter} onChange={event => setProgrammeFilter(event.target.value)}><option value="">All programmes</option>{data.programmes.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></Field>
      <Field label="Shooting status"><select aria-label="Filter calendar by status" className={field} value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option>{Object.entries(shootingLabels).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></Field>
    </div>
    <ShootingCalendar view={view} changeView={setView} selected={day} selectDate={setDay} today={today} events={visible} producerName={producerName} />
    {modal.action === 'view' && event && <SlideOver title={event.programme.name} subtitle={`Shooting ${event.shooting.number} · ${event.programme.channel}`} onClose={modal.close}>
      <div className="space-y-4 overflow-auto p-5">
        <Badge tone={event.status === 'completed' ? 'green' : event.status === 'missed' ? 'amber' : 'blue'}>{shootingLabels[event.status]}</Badge>
        <dl className="grid grid-cols-2 gap-4 text-sm">
          {[
            ['Date', dateTitle(event.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })],
            ['Time (Sri Lanka)', shootingTime(event.shooting.scheduledAt)], ['Location', event.shooting.location ?? 'To be set'],
            ['Producer', producerName(event.shooting.producerId) ?? 'Unavailable'], ['Notes', event.shooting.notes ?? 'No notes'],
            ['Actual completion', event.shooting.completedAt ? formatBroadcastTime(event.shooting.completedAt) : 'Not completed'],
            ['Completion notes', event.shooting.completionNotes ?? 'No notes'],
          ].map(([name, value]) => <div key={name} className="min-w-0"><dt className="text-neutral-600">{name}</dt><dd className="break-words font-semibold">{value}</dd></div>)}
        </dl>
        {!event.shooting.completedAt && !productionLocked(event.programme) && <ActionLink to={`?action=edit&programme=${event.programme.id}&id=${event.shooting.id}&date=${event.date}`}>Reschedule</ActionLink>}
      </div>
    </SlideOver>}
    {modal.action === 'new' && !data.programmes.length && <SlideOver title="Schedule shooting" onClose={modal.close}>
      <EmptyState title="Create a programme first" description="Each shooting belongs to a programme." />
      <div className="flex justify-center"><OverallAction to="/overall/programmes?action=new">Create Programme</OverallAction></div>
    </SlideOver>}
    {((modal.action === 'new' && data.programmes.length > 0) || editing) &&
      <OverallForm key={editing?.id ?? modal.programmeId ?? 'new'} title={editing ? 'Reschedule shooting' : 'Schedule shooting'} onClose={modal.close}
        submitLabel={editing ? 'Save schedule' : 'Schedule shooting'} onSave={fields => {
          const programmeId = editing && selected ? selected.id : value(fields, 'programme')
          const input = { scheduledAt: colomboInstant(value(fields, 'scheduled')), location: value(fields, 'location'), notes: value(fields, 'notes') }
          broadcastStore.commit(current => saveShooting(current, programmeId, input, new Date().toISOString(), editing?.id))
        }}>
        {editing ? <p className="text-sm font-semibold">{selected?.name} · Shooting {editing.number}</p> :
          <Field label="Programme"><select aria-label="Programme" name="programme" className={field} required defaultValue={selected?.id ?? ''}>
            <option value="">Choose programme</option>{data.programmes.map(programme => <option value={programme.id} key={programme.id}>{programme.name}</option>)}
          </select></Field>}
        <Field label="Scheduled date and time (Sri Lanka time)"><input name="scheduled" type="datetime-local" className={field} required
          defaultValue={editing ? localInput(editing.scheduledAt) : calendarDate(requestedDate) ? requestedDate + 'T09:00' : undefined} /></Field>
        <Field label="Location (optional)"><input className={field} name="location" defaultValue={editing?.location} /></Field>
        <Field label="Notes (optional)"><textarea className={field} name="notes" rows={3} defaultValue={editing?.notes} /></Field>
      </OverallForm>}
  </>
}
