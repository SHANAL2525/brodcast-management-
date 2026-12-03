import type { Actor, BroadcastData, Employee, EmployeeRole, Notification, NotificationRecipient, Programme, Stage, StageRecord } from '../../domain/models'
import { httpUrl, utcInstant } from '../../shared/validation'
import { productionComplete, shootingProgress } from './progress'
import { stageLabels } from './stageLabels'

export const platforms = ['Facebook', 'YouTube', 'Instagram', 'TikTok', 'Other'] as const
export type Action = 'shoot' | 'startEditing' | 'finishEditing' | 'preview' | 'correct' | 'approve' | 'telecast' | 'social' | 'publish'
export interface WorkflowInput {
  action: Action
  shootingId?: string
  notes?: string
  actualAt?: string
  fileReference?: string
  platform?: typeof platforms[number]
  urls?: string[]
}

const actorRoles: Record<Action, EmployeeRole> = {
  shoot: 'producer', preview: 'producer', correct: 'producer', approve: 'producer', telecast: 'producer',
  social: 'producer', startEditing: 'editor', finishEditing: 'editor', publish: 'socialMedia',
}

export function employeeForCode(employees: Employee[], code: string) {
  return employees.find(employee => employee.active && employee.code.toUpperCase() === code.trim().toUpperCase())
}

function completed(programme: Programme, stage: Stage) {
  return programme.production[stage].status === 'completed'
}

export function canAct(programme: Programme, employee: Employee, action: Action, shootingId?: string): boolean {
  const role = actorRoles[action]
  if (!employee.active || employee.role !== role || programme.assignments[role].employeeId !== employee.id) return false
  switch (action) {
    case 'shoot': return !completed(programme, 'approval') && programme.shootings.some(entry =>
      !entry.completedAt && (!shootingId || entry.id === shootingId) && entry.producerId === employee.id)
    case 'startEditing': return shootingProgress(programme).done && programme.production.editing.status === 'pending' && !completed(programme, 'approval')
    case 'finishEditing': return shootingProgress(programme).done && !completed(programme, 'editing') && !completed(programme, 'approval')
    case 'preview': return completed(programme, 'editing') && !completed(programme, 'preview') && !completed(programme, 'approval')
    case 'correct':
    case 'approve': return completed(programme, 'editing') && completed(programme, 'preview') && !completed(programme, 'approval')
      && !completed(programme, 'telecastHandover') && !completed(programme, 'socialHandover') && !completed(programme, 'socialUpload')
    case 'telecast': return completed(programme, 'approval') && !completed(programme, 'telecastHandover')
    case 'social': return completed(programme, 'approval') && !completed(programme, 'socialHandover')
    case 'publish': return completed(programme, 'socialHandover') && !completed(programme, 'socialUpload')
  }
}

function actualTime(value: string | undefined, actionAt: string) {
  if (value === undefined) return actionAt
  const instant = utcInstant(value)
  if (!instant) throw new Error('Enter a valid date and time.')
  if (instant > actionAt) throw new Error('The actual date and time cannot be in the future.')
  return instant
}

function publicationURLs(values: string[] | undefined) {
  const urls = (values ?? []).map(raw => raw.trim()).filter(Boolean).map(value => {
    const url = httpUrl(value)
    if (!url) throw new Error('Publication URLs must be valid HTTP or HTTPS links.')
    return url
  })
  return [...new Set(urls)]
}

export function applyWorkflow(
  data: Readonly<BroadcastData>, employeeId: string, programmeId: string, input: WorkflowInput, at = new Date().toISOString(),
): BroadcastData {
  const employee = data.employees.find(item => item.id === employeeId)
  if (!employee?.active) throw new Error('Select an active employee profile.')
  const programme = data.programmes.find(item => item.id === programmeId)
  if (!programme) throw new Error('Programme could not be found.')
  const { action, shootingId } = input
  if (!canAct(programme, employee, action, shootingId)) {
    throw new Error('This task is unavailable. Check the assignment, workflow prerequisites, or whether it was already completed.')
  }
  const actor: Actor = { kind: 'employee', id: employee.id, name: employee.name, code: employee.code, role: employee.role }
  const notes = input.notes?.trim() || undefined
  const next: Programme = { ...programme, production: { ...programme.production } }
  const notifications: Notification[] = []
  const management = [{ kind: 'admin' }, { kind: 'overall' }] as const
  const team = (...roles: EmployeeRole[]): NotificationRecipient[] => roles.map(role => ({
    kind: 'employee', employeeId: programme.assignments[role].employeeId,
  }))
  function notify(title: string, recipients: readonly NotificationRecipient[], message = programme!.name) {
    for (const recipient of recipients) {
      notifications.push({ id: crypto.randomUUID(), recipient, programmeId, type: 'production', title, message, createdAt: at })
    }
  }
  function stage(name: Stage, status: StageRecord['status'], fields: Partial<StageRecord> = {}) {
    next.production[name] = { status, actor, updatedAt: at, notes, ...(status === 'completed' ? { completedAt: at } : {}), ...fields }
  }
  let stageName: Stage
  let title: string
  let extra: Record<string, unknown> = {}

  switch (action) {
    case 'shoot': {
      const shooting = programme.shootings.find(item => item.id === shootingId)
      if (!shooting) throw new Error('Choose a shooting record.')
      const completedAt = actualTime(input.actualAt, at)
      next.shootings = programme.shootings.map(item => item.id === shooting.id
        ? { ...item, completedAt, completedBy: actor, recordedAt: at, completionNotes: notes } : item)
      const progress = shootingProgress(next)
      stageName = 'shooting'
      stage(stageName, progress.done ? 'completed' : 'inProgress')
      title = `Shooting ${shooting.number} completed`
      extra = { shootingId, previousShootingStatus: 'scheduled', newShootingStatus: 'completed', actualAt: completedAt, completed: progress.completed, planned: progress.planned }
      if (progress.done) {
        notify('Editing ready', team('editor'))
        notify('Shooting completed', management)
      }
      break
    }
    case 'startEditing':
      stageName = 'editing'
      title = 'Editing started'
      stage(stageName, 'inProgress', { fileReference: input.fileReference?.trim() || undefined })
      break
    case 'finishEditing': {
      stageName = 'editing'
      const corrected = data.activity.some(entry => entry.entity.type === 'programme' && entry.entity.id === programmeId && entry.action === 'Corrections requested')
      const fileReference = input.fileReference?.trim() || programme.production.editing.fileReference
      title = corrected ? 'Corrected editing resubmitted' : 'Editing completed'
      stage(stageName, 'completed', { fileReference })
      extra = { fileReference }
      notify('Producer preview required', team('producer'), `${programme.name} · ${title}`)
      break
    }
    case 'preview':
      stageName = 'preview'
      title = 'Producer preview completed'
      stage(stageName, 'completed')
      break
    case 'correct':
      if (!notes) throw new Error('Enter correction notes before requesting changes.')
      stageName = 'editing'
      title = 'Corrections requested'
      extra = { previousPreview: programme.production.preview, previousEditing: programme.production.editing, newPreviewStatus: 'pending' }
      stage('editing', 'pending', { fileReference: programme.production.editing.fileReference })
      stage('preview', 'pending', { notes: undefined })
      notify(title, team('editor'), `${programme.name} · ${notes}`)
      break
    case 'approve':
      stageName = 'approval'
      title = 'Producer approval completed'
      stage(stageName, 'completed')
      notify('Programme approved', team('editor', 'socialMedia'))
      break
    case 'telecast':
      stageName = 'telecastHandover'
      title = 'Telecast handover completed'
      stage(stageName, 'completed')
      break
    case 'social':
      stageName = 'socialHandover'
      title = 'Social media handover completed'
      stage(stageName, 'completed')
      notify(title, team('socialMedia'))
      break
    case 'publish': {
      stageName = 'socialUpload'
      title = 'Social media upload completed'
      const publishedAt = actualTime(input.actualAt, at)
      const urls = publicationURLs(input.urls)
      const platform = input.platform
      if (platform && !platforms.includes(platform)) throw new Error('Choose a supported publishing platform.')
      extra = { publishedAt, urls, platform }
      stage(stageName, 'completed', { publishedAt, urls, platform })
      notify(title, [...team('producer'), ...management])
      break
    }
  }

  if (productionComplete(next) && !productionComplete(programme)) notify('Programme production completed', management)
  return {
    ...data, programmes: data.programmes.map(item => item.id === programmeId ? next : item),
    activity: [...data.activity, {
      id: crypto.randomUUID(), entity: { type: 'programme', id: programmeId }, action: title, actor, at,
      changes: { stage: stageName, stageLabel: stageLabels[stageName], previousStatus: programme.production[stageName].status,
        newStatus: next.production[stageName].status, notes, ...extra },
    }],
    notifications: [...data.notifications, ...notifications],
  }
}
