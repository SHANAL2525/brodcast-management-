import type { BroadcastData, Employee, Programme } from '../../domain/models'
import { assignedProgrammes } from '../programmes/assignments'
import { productionComplete, shootingProgress } from '../production/progress'
import { canAct, type Action } from '../production/workflow'

export const actionLabels: Record<Action, string> = {
  shoot: 'Complete Shooting', startEditing: 'Start Editing', finishEditing: 'Finish Editing',
  preview: 'Watch and Check Video', correct: 'Request Changes', approve: 'Approve Video',
  telecast: 'Send to TV', social: 'Send to Social Media', publish: 'Confirm Video Uploaded',
}

export function personalTasks(programme: Programme, employee: Employee) {
  const production = programme.production
  if (employee.role === 'editor') return [{ label: 'Editing', done: production.editing.status === 'completed' }]
  if (employee.role === 'socialMedia') return [{ label: 'Social media publication', done: production.socialUpload.status === 'completed' }]
  return [
    ...programme.shootings.map(entry => ({ label: `Shooting ${entry.number}`, done: Boolean(entry.completedAt) })),
    { label: 'Preview', done: production.preview.status === 'completed' },
    { label: 'Approval', done: production.approval.status === 'completed' },
    { label: 'Telecast handover', done: production.telecastHandover.status === 'completed' },
    { label: 'Social media handover', done: production.socialHandover.status === 'completed' },
  ]
}

const nextStep: Record<Action, string> = {
  shoot: 'Mark a shoot as done', startEditing: 'Start editing', finishEditing: 'Finish editing',
  preview: 'Watch and check the video', correct: 'Ask for changes', approve: 'Approve the programme',
  telecast: 'Send to the TV team', social: 'Send to the social media team', publish: 'Confirm the video was uploaded',
}

export function readyActions(programme: Programme, employee: Employee) {
  return (Object.keys(actionLabels) as Action[]).filter(action =>
    action !== 'correct' && canAct(programme, employee, action))
}

export function workStatus(programme: Programme, employee: Employee): 'todo' | 'waiting' | 'finished' {
  if (personalTasks(programme, employee).every(task => task.done)) return 'finished'
  return readyActions(programme, employee).length ? 'todo' : 'waiting'
}

export function responsibility(programme: Programme, employee: Employee) {
  if (employee.role === 'editor' && !shootingProgress(programme).done) return 'Waiting for the producer to finish shooting.'
  if (employee.role === 'editor' && programme.production.editing.status === 'inProgress') return 'Editing in progress'
  if (employee.role === 'socialMedia' && programme.production.socialHandover.status !== 'completed') return 'Waiting for the producer to send the video.'
  const available = readyActions(programme, employee)
  if (available.includes('startEditing')) return nextStep.startEditing
  if (available.length) return available.map(action => nextStep[action]).join(' or ')
  return personalTasks(programme, employee).every(task => task.done) ? 'Your work is done' : 'Waiting for the next step'
}

export function programmesFor(data: BroadcastData, employee: Employee) {
  return employee.active ? assignedProgrammes(data.programmes, employee.id).filter(programme => employee.channels.includes(programme.channel)) : []
}

export function filterPersonal(programmes: Programme[], employee: Employee, search: string, channel: string, task: string, status: string) {
  return programmes.filter(programme =>
    `${programme.name} ${programme.id}`.toLowerCase().includes(search.trim().toLowerCase()) &&
    (!channel || programme.channel === channel) &&
    (!task || personalTasks(programme, employee).some(entry => entry.done === (task === 'completed'))) &&
    (!status || productionComplete(programme) === (status === 'completed')),
  )
}

export function markPersonalRead(data: Readonly<BroadcastData>, employeeId: string, at: string, notificationId?: string, visibleIds?: ReadonlySet<string>): BroadcastData {
  if (!data.employees.some(item => item.id === employeeId && item.active)) throw new Error('Select an active employee profile.')
  let changed = false
  const notifications = data.notifications.map(item => {
    if (item.recipient.kind !== 'employee' || item.recipient.employeeId !== employeeId || item.readAt || (notificationId && item.id !== notificationId) || (visibleIds && !visibleIds.has(item.id))) return item
    changed = true
    return { ...item, readAt: at }
  })
  return changed ? { ...data, notifications } : data
}
