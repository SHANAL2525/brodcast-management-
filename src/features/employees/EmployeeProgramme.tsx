import { Check, Circle } from 'lucide-react'
import { useState } from 'react'
import { stages, type BroadcastData, type Employee, type Programme } from '../../domain/models'
import { formatBroadcastTime } from '../../shared/time'
import { SlideOver } from '../../shared/ui/SlideOver'
import { broadcastStore } from '../../state/browserStore'
import { ActivityTimeline } from '../admin/ActivityTimeline'
import { stageComplete } from '../admin/monitoring'
import { Field, OverallForm } from '../overall/OverallUI'
import { field, value } from '../overall/uiHelpers'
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
  const pendingShoot = programme.shootings.find(shooting => canAct(programme, employee, 'shoot', shooting.id))
  const mainAction = actions.find(item => item !== 'correct')
  const primary: WorkflowInput | undefined = pendingShoot ? { action: 'shoot', shootingId: pendingShoot.id }
    : mainAction ? { action: mainAction } : undefined
  const labelFor = (item: Action) => item === 'finishEditing' && programme.production.editing.status !== 'completed' && corrections.length
    ? 'Submit Corrected Video' : actionLabels[item]
  const chosenLabel = action && labelFor(action.action)
  const explanation = primary?.action === 'preview' ? 'Watch the video where it is saved, then mark your check as done here.'
    : primary?.action === 'telecast' || primary?.action === 'social' ? 'Send the video outside this app. Use this button to record that you sent it.'
    : primary?.action === 'publish' ? 'Upload the video on the social platform first. Then record the upload here.'
    : primary?.action === 'shoot' ? 'Mark the shoot as done after filming has finished.'
    : primary?.action === 'approve' ? 'Approve the checked video, or ask the editor to make changes.'
    : primary ? 'Update this programme when you reach this step.' : undefined
  function openAction(input: WorkflowInput) {
    setSuccess('')
    setAction(input)
  }
  const actualLabel = action?.action === 'shoot' ? 'When did filming finish? (Sri Lanka time)' : 'When was it posted? (Sri Lanka time)'

  return <>
    <SlideOver title={programme.name} subtitle={`${programme.channel} · ${programme.type} · ${roleLabels[employee.role]}`} wide onClose={onClose}>
      <div className="min-h-0 space-y-5 overflow-auto p-4 sm:p-6">
        {success && <p role="status" className="rounded border border-neutral-300 bg-neutral-50 p-3 text-sm font-semibold">{success}</p>}
        <section className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4" aria-labelledby="next-job">
          <h3 id="next-job" className="text-sm font-bold tracking-wide text-red-800">YOUR NEXT JOB</h3>
          <p className="text-lg font-semibold">{primary ? labelFor(primary.action) : responsibility(programme, employee)}</p>
          {explanation && <p className="text-sm text-neutral-700">{explanation}</p>}
          <div className="flex flex-wrap gap-2">
            {primary && <button className="employee-action" onClick={() => openAction(primary)}>{primary.action === 'shoot' ? `Complete Shooting ${pendingShoot?.number}` : labelFor(primary.action)}</button>}
            {actions.filter(item => item !== mainAction).map(item => <button type="button" className="secondary-button" key={item}
              onClick={() => openAction({ action: item })}>{labelFor(item)}</button>)}
          </div>
          {employee.role === 'editor' && corrections.length > 0 && <a href="#changes-needed" className="inline-block text-sm font-semibold text-red-800 underline">View Changes Needed</a>}
        </section>
        <details open={employee.role === 'producer'} className="space-y-2 rounded-lg border border-neutral-200 p-3">
          <summary className="cursor-pointer font-semibold">Shooting · {progress.completed} of {progress.planned} done</summary>
          <ul className="divide-y divide-neutral-200 rounded border border-neutral-200">
          {programme.shootings.map(shooting => <li key={shooting.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
            <div><p className="font-semibold">Shooting {shooting.number} · {shooting.completedAt ? 'Completed' : 'Scheduled'}</p>
              <p>Scheduled {formatBroadcastTime(shooting.scheduledAt)}{shooting.location && ` · ${shooting.location}`}</p>
              {shooting.completedAt && <p>Completed {formatBroadcastTime(shooting.completedAt)}</p>}
              {shooting.completionNotes && <p className="break-words text-neutral-700">{shooting.completionNotes}</p>}
            </div>
            {shooting.id !== pendingShoot?.id && canAct(programme, employee, 'shoot', shooting.id) && <button type="button" className="secondary-button" onClick={() => openAction({ action: 'shoot', shootingId: shooting.id })}>Complete Shooting {shooting.number}</button>}
          </li>)}
          </ul>
        </details>
        {corrections.length > 0 && <section id="changes-needed" className="space-y-2 rounded-lg border border-neutral-200 p-3"><h3 className="font-semibold">Changes needed</h3>
          <ActivityTimeline entries={corrections} employees={data.employees} />
        </section>}
        <section className="space-y-2" aria-label="Production workflow">
          <h3 className="text-base font-semibold">Programme progress</h3>
          <ul className="divide-y divide-neutral-200 rounded border border-neutral-200">{stages.map(stage => {
            const record = programme.production[stage]
            const done = stageComplete(programme, stage)
            return <li key={stage} className="flex items-start justify-between gap-4 p-2.5 text-sm">
              <div className="min-w-0"><p className="font-semibold">{stageLabels[stage]}{record.status === 'inProgress' && stage === 'editing' && ' · In progress'}</p>
                {record.completedAt && <p className="text-xs text-neutral-600">{formatBroadcastTime(record.completedAt)}{record.actor && ` · ${record.actor.name}`}</p>}
                {record.fileReference && <p className="break-all text-xs">File reference {record.fileReference}</p>}
                {record.publishedAt && <p className="text-xs">Published {formatBroadcastTime(record.publishedAt)}{record.platform && ` · ${record.platform}`}</p>}
                {record.urls?.map(url => <p key={url} className="break-all text-xs">{url}</p>)}
              </div>
              <span className={`inline-flex shrink-0 items-center gap-1 ${done ? 'font-semibold text-red-800' : 'text-neutral-600'}`}>{done ? <Check size={16} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}{done ? 'Done' : 'To do'}</span>
            </li>
          })}</ul>
        </section>
        <details className="space-y-2 rounded-lg border border-neutral-200 p-3"><summary className="cursor-pointer font-semibold">Previous work</summary>
          <ActivityTimeline employees={data.employees} entries={data.activity.filter(entry => entry.entity.type === 'programme' && entry.entity.id === programme.id && entry.actor.kind === 'employee' && entry.changes.stage)} />
        </details>
        <details className="space-y-2 rounded-lg border border-neutral-200 p-3"><summary className="cursor-pointer font-semibold">Notes</summary>
          {stages.some(stage => programme.production[stage].notes) ? <ul className="space-y-2 text-sm">{stages.map(stage => programme.production[stage].notes && <li key={stage}><strong>{stageLabels[stage]}</strong><p className="break-words">{programme.production[stage].notes}</p></li>)}</ul> : <p className="text-sm text-neutral-600">No notes yet.</p>}
        </details>
        <details className="space-y-2 rounded-lg border border-neutral-200 p-3"><summary className="cursor-pointer font-semibold">Programme information</summary><p className="text-sm">{programme.channel} · {programme.type} · {programme.id}</p></details>
        <details className="space-y-2 rounded-lg border border-neutral-200 p-3"><summary className="cursor-pointer font-semibold">Production team</summary>
          <ul className="space-y-1 text-sm">{employeeRoles.map(role => {
            const member = data.employees.find(item => item.id === programme.assignments[role].employeeId)
            return <li key={role}>{roleLabels[role]} · {member?.name ?? 'Unavailable'}{member && ` · ${member.code}`}</li>
          })}</ul>
        </details>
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
        setSuccess('Update saved.')
      }}>
      <p className="text-sm font-semibold">{programme.name}</p>
      {(action.action === 'shoot' || action.action === 'publish') && <Field label={actualLabel}>
        <input name="actual" type="datetime-local" className={field} required defaultValue={localInput(new Date().toISOString())} />
      </Field>}
      <Field label={action.action === 'correct' ? 'What needs to change? (required)' : 'Notes (optional)'}>
        <textarea name="notes" className={field} rows={4} required={action.action === 'correct'} />
      </Field>
      {(action.action === 'startEditing' || action.action === 'finishEditing') && <Field label="Where is the edit saved? (optional)">
        <input name="fileReference" className={field} defaultValue={programme.production.editing.fileReference} />
      </Field>}
      {action.action === 'publish' && <>
        <Field label="Publishing platform (optional)"><select aria-label="Publishing platform" name="platform" className={field}>
          <option value="">Choose platform</option>{platforms.map(platform => <option key={platform}>{platform}</option>)}
        </select></Field>
        <details className="rounded-lg border border-neutral-200 p-3"><summary className="cursor-pointer font-semibold">Add Published Link</summary>
          <div className="mt-3"><Field label="Links to the posts (optional, one per line)"><textarea name="urls" className={field} rows={3} /></Field></div>
        </details>
      </>}
    </OverallForm>}
  </>
}
