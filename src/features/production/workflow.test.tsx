import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { stages, type BroadcastData } from '../../domain/models'
import { createBroadcastStore } from '../../state/broadcastStore'
import { createBroadcastStorage } from '../../storage/broadcastStorage'
import { createSampleData } from '../../storage/sampleData'
import { ProgrammeMatrix } from '../admin/ProgrammeMatrix'
import { markPersonalRead, personalTasks, programmesFor, workStatus } from '../employees/personal'
import { saveProgramme, recordPayment, type ProgrammeInput } from '../overall/operations'
import { refreshPaymentAlerts } from '../overall/paymentAlerts'
import { paymentBalance } from '../payments/balance'
import { productionComplete } from './progress'
import { applyWorkflow, canAct, employeeForCode, type WorkflowInput } from './workflow'

const at = '2026-12-04T12:00:00.000Z'
const team = { producer: 'sample-producer-0', editor: 'sample-editor-0', socialMedia: 'sample-socialMedia-0' }
const input: ProgrammeInput = {
  name: 'Workflow Test', channel: 'APLUS TV', type: 'Outdoor', team,
  payment: { type: 'paid', agreedMinor: 10000000, dueDate: '2026-12-05' },
}
const start = saveProgramme(createSampleData(Date.parse(at)), input, at, undefined,
  Array.from({ length: 4 }, () => ({ scheduledAt: at })))
const programmeId = start.programmes.at(-1)!.id
const programme = (data: BroadcastData) => data.programmes.find(item => item.id === programmeId)!
const apply = (data: BroadcastData, employeeId: string, action: WorkflowInput) => applyWorkflow(data, employeeId, programmeId, action, at)
const runShoots = (data: BroadcastData) => programme(data).shootings.reduce((current, shooting) =>
  apply(current, team.producer, { action: 'shoot', shootingId: shooting.id }), data)

describe('employee workflows', () => {
  it('moves work between Waiting, To Do, and Finished based on real action eligibility', () => {
    const editor = employeeForCode(start.employees, 'EDT-001')!
    const producer = employeeForCode(start.employees, 'PRD-001')!
    expect(workStatus(programme(start), producer)).toBe('todo')
    expect(workStatus(programme(start), editor)).toBe('waiting')
    const filmed = runShoots(start)
    expect(workStatus(programme(filmed), editor)).toBe('todo')
    const edited = apply(filmed, team.editor, { action: 'finishEditing' })
    expect(workStatus(programme(edited), editor)).toBe('finished')
  })

  it('resolves active profile codes and shows programmes by current internal employee ID', () => {
    const producer = employeeForCode(start.employees, ' prd-001 ')!
    expect(producer.id).toBe(team.producer)
    expect(employeeForCode(start.employees, 'INVALID')).toBeUndefined()
    expect(employeeForCode([{ ...producer, active: false }], producer.code)).toBeUndefined()
    expect(programmesFor(start, producer)).toContain(programme(start))
    const reassigned = saveProgramme(start, { ...input, team: { ...team, producer: 'sample-producer-1' } }, at, programmeId)
    expect(programmesFor(reassigned, producer)).not.toContain(programme(reassigned))
    expect(reassigned.notifications.at(-2)).toMatchObject({ type: 'assignmentRemoved', recipient: { employeeId: team.producer } })
    expect(reassigned.notifications.at(-1)).toMatchObject({ title: 'Programme reassigned', recipient: { employeeId: 'sample-producer-1' } })
    expect(personalTasks(programme(start), producer)).toHaveLength(8)
  })

  it('rejects unauthorized actors, skipped prerequisites, duplicate completions, and invalid actual time', () => {
    const shootingId = programme(start).shootings[0]!.id
    expect(() => apply(start, 'missing', { action: 'shoot', shootingId })).toThrow('active employee')
    expect(() => apply(start, 'sample-producer-1', { action: 'shoot', shootingId })).toThrow('unavailable')
    expect(() => apply(start, team.editor, { action: 'shoot', shootingId })).toThrow('unavailable')
    expect(() => apply(start, team.editor, { action: 'finishEditing' })).toThrow('unavailable')
    expect(() => apply(start, team.producer, { action: 'preview' })).toThrow('unavailable')
    expect(() => apply(start, team.producer, { action: 'approve' })).toThrow('unavailable')
    expect(() => apply(start, team.socialMedia, { action: 'publish' })).toThrow('unavailable')
    expect(() => apply(start, team.producer, { action: 'shoot', shootingId, actualAt: '2026-12-06T12:00:00.000Z' })).toThrow('future')
    const first = apply(start, team.producer, { action: 'shoot', shootingId, notes: 'Camera finished' })
    expect(() => apply(first, team.producer, { action: 'shoot', shootingId })).toThrow('unavailable')
    expect(first.notifications).toHaveLength(start.notifications.length)
    expect(programme(first).shootings[0]).toMatchObject({ completionNotes: 'Camera finished', completedAt: at, recordedAt: at })
    expect(programme(first).production.shooting.status).toBe('inProgress')
  })

  it('aggregates shooting and drives independent management matrix indicators from persisted records', () => {
    const first = apply(start, team.producer, { action: 'shoot', shootingId: programme(start).shootings[0]!.id })
    const last = programme(first).shootings.slice(1).reduce((current, shooting) =>
      apply(current, team.producer, { action: 'shoot', shootingId: shooting.id }), first)
    const shootingMarkup = (data: BroadcastData) => renderToStaticMarkup(<ProgrammeMatrix programmes={[programme(data)]}
      payments={data.payments} now={at} openProgramme={() => {}} />)
    expect(shootingMarkup(first)).toContain('Shooting: 1/4, incomplete')
    expect(shootingMarkup(last)).toContain('Shooting: 4/4, completed')
    expect(last.notifications.filter(item => item.programmeId === programmeId && item.title === 'Editing ready'))
      .toEqual([expect.objectContaining({ recipient: { kind: 'employee', employeeId: team.editor } })])
    const editing = apply(last, team.editor, { action: 'startEditing', fileReference: 'Cut 1' })
    expect(shootingMarkup(editing)).toContain('Editing: incomplete')
    const edited = apply(editing, team.editor, { action: 'finishEditing' })
    expect(programme(edited).production.editing.fileReference).toBe('Cut 1')
    expect(shootingMarkup(edited)).toContain('Editing: completed')
    expect(edited.notifications.at(-1)).toMatchObject({ title: 'Producer preview required', recipient: { employeeId: team.producer } })
  })

  it('preserves prior completion history through corrections, allows social first, and completes only after telecast', () => {
    const edited = apply(runShoots(start), team.editor, { action: 'finishEditing' })
    const preview = apply(edited, team.producer, { action: 'preview' })
    expect(() => apply(preview, team.producer, { action: 'correct' })).toThrow('correction notes')
    const correction = apply(preview, team.producer, { action: 'correct', notes: 'Trim the intro' })
    expect(programme(correction).production.editing.status).toBe('pending')
    expect(programme(correction).production.preview.status).toBe('pending')
    expect(programme(correction).production.shooting.status).toBe('completed')
    expect(correction.activity.at(-1)).toMatchObject({ actor: { code: 'PRD-001', role: 'producer' },
      at, changes: { notes: 'Trim the intro', previousPreview: { completedAt: at }, previousEditing: { completedAt: at } } })
    expect(correction.notifications.at(-1)).toMatchObject({ title: 'Corrections requested', recipient: { employeeId: team.editor } })
    const resubmitted = apply(correction, team.editor, { action: 'finishEditing' })
    expect(resubmitted.activity.at(-1)?.action).toBe('Corrected editing resubmitted')
    expect(() => apply(resubmitted, team.producer, { action: 'approve' })).toThrow('unavailable')
    const fresh = apply(resubmitted, team.producer, { action: 'preview' })
    expect(fresh.activity.filter(item => item.entity.id === programmeId && item.action === 'Producer preview completed')).toHaveLength(2)
    const approved = apply(fresh, team.producer, { action: 'approve' })
    expect(() => apply(approved, team.producer, { action: 'correct', notes: 'More' })).toThrow('unavailable')
    const social = apply(approved, team.producer, { action: 'social' })
    expect(programme(social).production.telecastHandover.status).toBe('pending')
    expect(() => apply(social, team.socialMedia, { action: 'publish', urls: ['javascript:alert(1)'] })).toThrow('HTTP or HTTPS')
    const published = apply(social, team.socialMedia, { action: 'publish', platform: 'TikTok', urls: ['https://example.com/watch'] })
    expect(productionComplete(programme(published))).toBe(false)
    expect(published.notifications.filter(item => item.programmeId === programmeId && item.title === 'Social media upload completed')
      .map(item => item.recipient.kind)).toEqual(['employee', 'admin', 'overall'])
    const complete = apply(published, team.producer, { action: 'telecast' })
    expect(stages.every(stage => programme(complete).production[stage].status === 'completed')).toBe(true)
    expect(productionComplete(programme(complete))).toBe(true)
    expect(paymentBalance(programme(complete), complete.payments, at).outstandingMinor).toBe(10000000)
    expect(complete.notifications.filter(item => item.programmeId === programmeId && item.title === 'Programme production completed')
      .map(item => item.recipient.kind)).toEqual(['admin', 'overall'])
    expect(() => apply(complete, team.producer, { action: 'telecast' })).toThrow('unavailable')
  })

  it('keeps both correction cycles and emits a distinct preview notification for each successful resubmission', () => {
    const edited = apply(runShoots(start), team.editor, { action: 'finishEditing' })
    const corrected = ['Trim the intro', 'Restore the closing credit'].reduce((current, notes) => {
      const preview = apply(current, team.producer, { action: 'preview' })
      const correction = apply(preview, team.producer, { action: 'correct', notes })
      return apply(correction, team.editor, { action: 'finishEditing' })
    }, edited)
    expect(corrected.activity.filter(item => item.entity.id === programmeId && item.action === 'Corrections requested')
      .map(item => item.changes.notes)).toEqual(['Trim the intro', 'Restore the closing credit'])
    const notices = corrected.notifications.filter(item => item.programmeId === programmeId && item.title === 'Producer preview required')
    expect(notices).toHaveLength(3)
    expect(new Set(notices.map(item => item.id)).size).toBe(3)
  })

  it('persists personal read state and rolls back the whole action on storage failure', () => {
    let raw: string | null = null
    let fail = false
    const storage = createBroadcastStorage(() => ({
      getItem: () => raw, setItem: (_key, value) => { if (fail) throw new Error('Quota exceeded'); raw = value },
    }))
    storage.save(start)
    const store = createBroadcastStore(storage)
    const anchor = store.getState().data
    const shootingId = programme(start).shootings[0]!.id
    fail = true
    expect(() => store.commit(current => apply(current, team.producer, { action: 'shoot', shootingId }))).toThrow('could not be saved')
    expect(store.getState().data).toBe(anchor)
    fail = false
    store.commit(current => apply(current, team.producer, { action: 'shoot', shootingId }))
    store.commit(current => markPersonalRead(current, team.producer, at))
    const restored = storage.load()
    expect(programme(restored).shootings[0]?.completedAt).toBe(at)
    const assigned = restored.notifications.filter(item => item.programmeId === programmeId)
    expect(assigned.find(item => item.recipient.kind === 'employee' && item.recipient.employeeId === team.producer)?.readAt).toBe(at)
    expect(assigned.find(item => item.recipient.kind === 'employee' && item.recipient.employeeId === team.editor)?.readAt).toBeUndefined()
  })

  it('resolves payment reminders after status changes and settlement while preserving persistent history', () => {
    const outstanding = refreshPaymentAlerts(start, at)
    const overdueAt = '2026-12-06T12:00:00.000Z'
    const overdue = refreshPaymentAlerts(outstanding, overdueAt)
    const related = overdue.notifications.filter(item => item.programmeId === programmeId)
    expect(related.filter(item => item.type === 'outstandingPayment' && item.resolvedAt === overdueAt)).toHaveLength(2)
    expect(related.filter(item => item.type === 'overduePayment' && !item.readAt)).toHaveLength(2)
    expect(refreshPaymentAlerts(overdue, overdueAt)).toBe(overdue)
    const settled = recordPayment(overdue, programmeId, { amountMinor: 10000000, paidAt: overdueAt, method: 'Cash' }, overdueAt)
    const checked = refreshPaymentAlerts(settled, overdueAt)
    expect(checked.notifications.filter(item => item.programmeId === programmeId && item.type === 'overduePayment' && item.resolvedAt)).toHaveLength(2)
  })

  it('exposes available actions only to the correct active assignee', () => {
    const producer = employeeForCode(start.employees, 'PRD-001')!
    expect(canAct(programme(start), producer, 'shoot')).toBe(true)
    expect(canAct(programme(start), { ...producer, active: false }, 'shoot')).toBe(false)
    expect(canAct(programme(start), employeeForCode(start.employees, 'PRD-002')!, 'shoot')).toBe(false)
    expect(canAct(programme(start), producer, 'publish')).toBe(false)
  })
})
