import { useState } from 'react'
import { stages, type BroadcastData, type Employee, type Programme } from '../../domain/models'
import { formatBroadcastTime } from '../../shared/time'
import { SlideOver } from '../../shared/ui/SlideOver'
import { broadcastStore } from '../../state/browserStore'
import { ActivityTimeline } from '../admin/ActivityTimeline'
import { ProductionStageIndicator } from '../admin/ProductionStageIndicator'
import { stageComplete } from '../admin/monitoring'
import { Field, field, OverallForm, value } from '../overall/OverallUI'
import { colomboInstant, localInput } from '../overall/format'
import { employeeRoles, roleLabels } from '../overall/operations'
import { shootingProgress } from '../production/progress'
import { stageLabels } from '../production/stageLabels'
import { applyWorkflow, canAct, platforms, type Action, type WorkflowInput } from '../production/workflow'
import { actionLabels, responsibility } from './personal'

export function EmployeeProgramme({ programme, employee, data, onClose }: {
  programme: Programme; employee: Employee; data: BroadcastData; onClose: () => void
}) {
  const [action, setAction] = useState<WorkflowInput>()
  const [success, setSuccess] = useState('')
  const progress = shootingProgress(programme)
  const corrections = data.activity.filter(entry => entry.entity.type === 'programme' && entry.entity.id === programme.id
    && entry.action === 'Corrections requested').sort((a, b) => a.at.localeCompare(b.at))
  const actions = (Object.keys(actionLabels) as Action[]).filter(item => item !== 'shoot' && canAct(programme, employee, item))
  const chosenLabel = action && (action.action === 'finishEditing' && corrections.length ? 'Resubmit corrected editing' : actionLabels[action.action])
  const actualLabel = action?.action === 'shoot' ? 'Actual shooting completion (Sri Lanka time)' : 'Publication date and time (Sri Lanka time)'

  return <>
    <SlideOver title={programme.name} subtitle={`${programme.channel} · ${programme.type} · ${roleLabels[employee.role]}`} wide onClose={onClose}>
      <div className="min-h-0 space-y-5 overflow-auto p-4 sm:p-6">
        {success && <p role="status" className="rounded border border-neutral-300 bg-neutral-50 p-3 text-sm font-semibold">{success}</p>}
        <div className="space-y-1"><p className="break-all text-xs text-neutral-600">{programme.id}</p>
          <h3 className="section-title">Current responsibility</h3><p className="text-sm">{responsibility(programme, employee)}</p></div>
        <section className="space-y-2" aria-label="Production workflow">
          <h3 className="section-title">Production workflow</h3>
          <ul className="divide-y divide-neutral-200 rounded border border-neutral-200">{stages.map(stage => {
            const record = programme.production[stage]
            const done = stageComplete(programme, stage)
            return <li key={stage} className="flex items-start justify-between gap-4 p-2.5 text-sm">
              <div className="min-w-0"><p className="font-semibold">{stageLabels[stage]}{record.status === 'inProgress' && stage === 'editing' && ' · In progress'}</p>
                {record.completedAt && <p className="text-xs text-neutral-600">{formatBroadcastTime(record.completedAt)}{record.actor && ` · ${record.actor.name}`}</p>}
                {record.notes && <p className="break-words text-xs text-neutral-700">{record.notes}</p>}
                {record.fileReference && <p className="break-all text-xs">File reference {record.fileReference}</p>}
                {record.publishedAt && <p className="text-xs">Published {formatBroadcastTime(record.publishedAt)}{record.platform && ` · ${record.platform}`}</p>}
                {record.urls?.map(url => <p key={url} className="break-all text-xs">{url}</p>)}
              </div>
              <ProductionStageIndicator label={stageLabels[stage]} completed={done} count={stage === 'shooting' ? `${progress.completed}/${progress.planned}` : undefined} />
            </li>
          })}</ul>
        </section>
        {actions.length > 0 && <section className="space-y-2" aria-label="Available production actions">
          <h3 className="section-title">Available actions</h3>
          <div className="flex flex-wrap gap-2">{actions.map(item => <button className="employee-action" key={item} onClick={() => { setSuccess(''); setAction({ action: item }) }}>
            {item === 'finishEditing' && corrections.length ? 'Resubmit corrected editing' : actionLabels[item]}
          </button>)}</div>
        </section>}
        <section className="space-y-2" aria-label="Shooting records">
          <h3 className="section-title">Shooting records · {progress.completed}/{progress.planned}</h3>
          <ul className="divide-y divide-neutral-200 rounded border border-neutral-200">
          {programme.shootings.map(shooting => <li key={shooting.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
            <div><p className="font-semibold">Shooting {shooting.number} · {shooting.completedAt ? 'Completed' : 'Scheduled'}</p>
              <p>Scheduled {formatBroadcastTime(shooting.scheduledAt)}{shooting.location && ` · ${shooting.location}`}</p>
              {shooting.completedAt && <p>Completed {formatBroadcastTime(shooting.completedAt)}</p>}
              {shooting.completionNotes && <p className="break-words text-neutral-700">{shooting.completionNotes}</p>}
            </div>
            {canAct(programme, employee, 'shoot', shooting.id) && <button className="employee-action"
              onClick={() => { setSuccess(''); setAction({ action: 'shoot', shootingId: shooting.id }) }}>Complete shooting {shooting.number}</button>}
          </li>)}
          </ul>
        </section>
        {corrections.length > 0 && <section className="space-y-2"><h3 className="section-title">Correction history</h3>
          <ActivityTimeline entries={corrections} employees={data.employees} />
        </section>}
        <section className="space-y-2"><h3 className="section-title">Assigned production team</h3>
          <ul className="space-y-1 text-sm">{employeeRoles.map(role => {
            const member = data.employees.find(item => item.id === programme.assignments[role].employeeId)
            return <li key={role}>{roleLabels[role]} · {member?.name ?? 'Unavailable'}{member && ` · ${member.code}`}</li>
          })}</ul>
        </section>
      </div>
    </SlideOver>
    {action && <OverallForm title={chosenLabel ?? 'Confirm production action'} submitLabel={chosenLabel}
      onClose={() => setAction(undefined)} onSave={fields => {
        const actionDate = value(fields, 'actual')
        broadcastStore.commit(current => applyWorkflow(current, employee.id, programme.id, {
          ...action, notes: value(fields, 'notes'), actualAt: actionDate ? colomboInstant(actionDate) : undefined,
          fileReference: value(fields, 'fileReference'), platform: (value(fields, 'platform') || undefined) as WorkflowInput['platform'],
          urls: value(fields, 'urls').split(/\r?\n/),
        }))
        setSuccess('Production update saved.')
      }}>
      <p className="text-sm font-semibold">{programme.name}</p>
      {(action.action === 'shoot' || action.action === 'publish') && <Field label={actualLabel}>
        <input name="actual" type="datetime-local" className={field} required defaultValue={localInput(new Date().toISOString())} />
      </Field>}
      <Field label={action.action === 'correct' ? 'Correction notes (required)' : 'Action notes (optional)'}>
        <textarea name="notes" className={field} rows={4} required={action.action === 'correct'} />
      </Field>
      {(action.action === 'startEditing' || action.action === 'finishEditing') && <Field label="File reference or storage location (optional)">
        <input name="fileReference" className={field} defaultValue={programme.production.editing.fileReference} />
      </Field>}
      {action.action === 'publish' && <>
        <Field label="Publishing platform (optional)"><select aria-label="Publishing platform" name="platform" className={field}>
          <option value="">Choose platform</option>{platforms.map(platform => <option key={platform}>{platform}</option>)}
        </select></Field>
        <Field label="Publication URLs (optional, one per line)"><textarea name="urls" className={field} rows={3} /></Field>
      </>}
    </OverallForm>}
  </>
}
