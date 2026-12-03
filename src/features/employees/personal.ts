import type { BroadcastData, Employee, Programme } from '../../domain/models'
import { assignedProgrammes } from '../programmes/assignments'
import { productionComplete, shootingProgress } from '../production/progress'
import { canAct, type Action } from '../production/workflow'

export const actionLabels: Record<Action, string> = {
  shoot: 'Complete shooting', startEditing: 'Start editing', finishEditing: 'Complete editing',
  preview: 'Complete preview', correct: 'Request corrections', approve: 'Approve programme',
  telecast: 'Complete telecast handover', social: 'Complete social media handover', publish: 'Confirm publication',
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

export function responsibility(programme: Programme, employee: Employee) {
  if (employee.role === 'editor' && !shootingProgress(programme).done) return 'Waiting for shooting completion'
  if (employee.role === 'editor' && programme.production.editing.status === 'inProgress') return 'Editing in progress'
  if (employee.role === 'socialMedia' && programme.production.socialHandover.status !== 'completed') return 'Waiting for social media handover'
  const available = (Object.keys(actionLabels) as Action[]).filter(action => action !== 'correct' && canAct(programme, employee, action))
  if (available.length) return available.map(action => actionLabels[action]).join(' · ')
  return personalTasks(programme, employee).every(task => task.done) ? 'Personal work complete' : 'Waiting for another production stage'
}

export function programmesFor(data: BroadcastData, employee: Employee) {
  return employee.active ? assignedProgrammes(data.programmes, employee.id) : []
}

export function filterPersonal(programmes: Programme[], employee: Employee, search: string, channel: string, task: string, status: string) {
  return programmes.filter(programme =>
    `${programme.name} ${programme.id}`.toLowerCase().includes(search.trim().toLowerCase()) &&
    (!channel || programme.channel === channel) &&
    (!task || personalTasks(programme, employee).some(entry => entry.done === (task === 'completed'))) &&
    (!status || productionComplete(programme) === (status === 'completed')),
  )
}

export function markPersonalRead(data: Readonly<BroadcastData>, employeeId: string, at: string, notificationId?: string): BroadcastData {
  if (!data.employees.some(item => item.id === employeeId && item.active)) throw new Error('Select an active employee profile.')
  let changed = false
  const notifications = data.notifications.map(item => {
    if (item.recipient.kind !== 'employee' || item.recipient.employeeId !== employeeId || item.readAt || (notificationId && item.id !== notificationId)) return item
    changed = true
    return { ...item, readAt: at }
  })
  return changed ? { ...data, notifications } : data
}
