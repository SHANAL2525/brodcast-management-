import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { formatBroadcastTime } from '../../shared/time'
import { SlideOver } from '../../shared/ui/SlideOver'
import { EmptyState } from '../../shared/ui/EmptyState'
import { broadcastStore } from '../../state/browserStore'
import { card, field, Field, OverallAction, OverallForm, OverallHeading, useOverallAction, value } from './OverallUI'
import { colomboInstant, localInput } from './format'
import { productionLocked, saveShooting } from './operations'

export function ShootingPage() {
  const data = useStore(broadcastStore, state => state.data)
  const modal = useOverallAction()
  if (!data) return <EmptyState title="Shooting data unavailable" />
  const selected = data.programmes.find(programme => programme.id === modal.programmeId)
  const editing = modal.action === 'edit' ? selected?.shootings.find(item => item.id === modal.entryId) : undefined
  const rows = data.programmes.flatMap(programme => programme.shootings.map(shooting => ({ programme, shooting })))
    .sort((a, b) => a.shooting.scheduledAt.localeCompare(b.shooting.scheduledAt))
  return <>
    <OverallHeading title="Shooting Schedules" action={data.programmes.length > 0 && <OverallAction to="?action=new">Schedule Shooting</OverallAction>} />
    <section className={card}>
      {rows.length ? <div className="relative overflow-auto focus-visible:outline-offset-[-2px]" role="region" aria-label="Shooting schedule table" tabIndex={0}><table className="overall-table">
        <thead><tr><th>Programme</th><th>Shooting</th><th>Scheduled (Sri Lanka time)</th><th>Location</th><th>Producer</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{rows.map(({ programme, shooting }) => <tr key={shooting.id}>
          <th scope="row">{programme.name}</th><td>{shooting.number}</td><td>{formatBroadcastTime(shooting.scheduledAt)}</td>
          <td>{shooting.location || '—'}</td><td>{data.employees.find(item => item.id === shooting.producerId)?.name ?? '—'}</td>
          <td>{shooting.completedAt ? 'Completed' : 'Scheduled'}</td>
          <td>{!shooting.completedAt && !productionLocked(programme) &&
            <Link className="font-semibold text-red-800 underline" to={`?action=edit&programme=${programme.id}&id=${shooting.id}`}>Reschedule</Link>}</td>
        </tr>)}</tbody>
      </table></div> : <EmptyState title="No scheduled shootings" description="Create a programme or schedule a shooting to start planning." />}
    </section>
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
          defaultValue={editing ? localInput(editing.scheduledAt) : undefined} /></Field>
        <Field label="Location (optional)"><input className={field} name="location" defaultValue={editing?.location} /></Field>
        <Field label="Notes (optional)"><textarea className={field} name="notes" rows={3} defaultValue={editing?.notes} /></Field>
      </OverallForm>}
  </>
}
