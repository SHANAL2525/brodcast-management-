import { channels, stages, type Actor, type ActivityEntry, type BroadcastData, type Employee, type EmployeeRole, type Programme } from '../../domain/models'
import { calendarDate, httpUrl, utcInstant } from '../../shared/validation'
import { employeeCode } from '../employees/codes'
import { paymentBalance, validatePaymentAmount } from '../payments/balance'
import { makeAssignment } from '../programmes/assignments'

export const roleLabels: Record<EmployeeRole, string> = { producer: 'Producer', editor: 'Editor', socialMedia: 'Social Media Employee' }
export const employeeRoles = Object.keys(roleLabels) as EmployeeRole[]
const actor: Actor = { kind: 'overall', id: 'overall', name: 'Overall Operations' }
const id = () => crypto.randomUUID()

function activity(entity: ActivityEntry['entity'], action: string, at: string, changes: ActivityEntry['changes']): ActivityEntry {
  return { id: id(), entity, action, actor, at, changes }
}

function required(value: string, message: string) {
  if (!value.trim()) throw new Error(message)
  return value.trim()
}

function instant(value: string) {
  const normalized = utcInstant(value)
  if (!normalized) throw new Error('Enter a valid date and time.')
  return normalized
}

export type EmployeeInput = Pick<Employee, 'name' | 'designation' | 'channels' | 'role' | 'active' | 'avatarUrl' | 'contact'>

export function saveEmployee(data: Readonly<BroadcastData>, input: EmployeeInput, at: string, employeeId?: string): BroadcastData {
  const previous = data.employees.find(item => item.id === employeeId)
  if (employeeId && !previous) throw new Error('Employee could not be found.')
  const name = required(input.name, 'Enter the employee name.')
  const designation = required(input.designation, 'Enter a designation.')
  const assignedChannels = [...new Set(input.channels)]
  if (!assignedChannels.length || assignedChannels.some(channel => !channels.includes(channel))) throw new Error('Choose at least one television channel.')
  if (!employeeRoles.includes(input.role)) throw new Error('Choose an employee role.')
  const avatarUrl = input.avatarUrl?.trim() || undefined
  if (avatarUrl && !httpUrl(avatarUrl)) throw new Error('Use an HTTP or HTTPS avatar URL.')
  if (previous && data.programmes.some(programme => employeeRoles.some(role =>
    programme.assignments[role].employeeId === previous.id && (role !== input.role || !assignedChannels.includes(programme.channel)),
  ))) throw new Error('Reassign existing programmes before changing the role or removing an assigned channel.')

  const sequences = { ...data.employeeSequences }
  let code = previous?.code
  if (!code) {
    do {
      sequences[input.role] += 1
      code = employeeCode(input.role, sequences[input.role])
    } while (data.employees.some(employee => employee.code === code))
  }
  const employee: Employee = {
    ...input, name, designation, avatarUrl, contact: input.contact?.trim() || undefined,
    channels: assignedChannels, id: previous?.id ?? id(), code, createdAt: previous?.createdAt ?? at,
  }
  const action = !previous ? 'Employee created' : previous.active === input.active ? 'Employee profile updated'
    : input.active ? 'Employee activated' : 'Employee deactivated'
  return {
    ...data, employeeSequences: sequences,
    employees: previous ? data.employees.map(item => item.id === employee.id ? employee : item) : [...data.employees, employee],
    activity: [...data.activity, activity({ type: 'employee', id: employee.id }, action, at, { code, role: employee.role, active: employee.active })],
  }
}

export type ProgrammeInput = Pick<Programme, 'name' | 'channel' | 'type' | 'payment' | 'notes'> & { team: Record<EmployeeRole, string> }
export type ShootingInput = { scheduledAt: string; location?: string; notes?: string }

function findProgramme(data: Readonly<BroadcastData>, programmeId: string) {
  const programme = data.programmes.find(item => item.id === programmeId)
  if (!programme) throw new Error('Programme could not be found.')
  return programme
}

function shootingRecord(programme: Programme, input: ShootingInput, number: number) {
  return { id: id(), number, scheduledAt: instant(input.scheduledAt), producerId: programme.assignments.producer.employeeId,
    location: input.location?.trim() || undefined, notes: input.notes?.trim() || undefined }
}

export function productionLocked(programme: Programme) {
  return programme.production.approval.status === 'completed' || programme.production.telecastHandover.status === 'completed'
    || programme.production.socialHandover.status === 'completed' || programme.production.socialUpload.status === 'completed'
}

export function saveProgramme(
  data: Readonly<BroadcastData>, input: ProgrammeInput, at: string, programmeId?: string, initialSchedule: ShootingInput[] = [],
): BroadcastData {
  const existing = programmeId ? findProgramme(data, programmeId) : undefined
  const name = required(input.name, 'Enter a programme name.')
  if (!channels.includes(input.channel) || !['Indoor', 'Outdoor'].includes(input.type)) throw new Error('Choose a valid channel and programme type.')
  if (existing && productionLocked(existing)) {
    if (existing.channel !== input.channel) throw new Error('An approved or distributed programme cannot change channels.')
    if (employeeRoles.some(role => existing.assignments[role].employeeId !== input.team[role])) {
      throw new Error('The production team cannot be reassigned after approval or handover.')
    }
  }
  if (!existing && !initialSchedule.length) throw new Error('Schedule at least one shooting.')
  const received = data.payments.filter(item => item.programmeId === programmeId).reduce((sum, item) => sum + item.amountMinor, 0)
  if (input.payment.type === 'paid') {
    const { agreedMinor, dueDate } = input.payment
    if (!Number.isSafeInteger(agreedMinor) || agreedMinor <= 0 || agreedMinor < received) throw new Error('The agreed payment must be positive and cover payments already received.')
    if (!calendarDate(dueDate)) throw new Error('Enter a valid payment due date.')
  } else if (received > 0) throw new Error('A programme with payments received cannot become non-paid.')

  const assignments = Object.fromEntries(employeeRoles.map(role => {
    const current = existing?.assignments[role]
    return [role, current && current.employeeId === input.team[role] && existing?.channel === input.channel
      ? current : makeAssignment(data.employees, input.team[role], role, input.channel, actor, at)]
  })) as Programme['assignments']
  let programmeIdToSave = existing?.id
  if (!programmeIdToSave) {
    do {
      programmeIdToSave = `PRG-${id().slice(0, 8).toUpperCase()}`
    } while (data.programmes.some(item => item.id === programmeIdToSave))
  }
  const programme: Programme = {
    name, channel: input.channel, type: input.type, payment: input.payment, notes: input.notes?.trim() || undefined,
    id: programmeIdToSave, createdAt: existing?.createdAt ?? at, createdBy: existing?.createdBy ?? actor,
    assignments, shootings: existing?.shootings ?? [],
    production: existing?.production ?? { shooting: { status: 'pending' }, editing: { status: 'pending' }, preview: { status: 'pending' },
      approval: { status: 'pending' }, telecastHandover: { status: 'pending' }, socialHandover: { status: 'pending' }, socialUpload: { status: 'pending' } },
  }
  programme.shootings = existing
    ? existing.shootings.map(shooting => shooting.completedAt ? shooting : { ...shooting, producerId: assignments.producer.employeeId })
    : initialSchedule.map((shooting, index) => shootingRecord(programme, shooting, index + 1))
  const entity = { type: 'programme', id: programme.id } as const
  const entries = [...data.activity, activity(entity, existing ? 'Programme updated' : 'Programme created', at, { name, channel: programme.channel })]
  const notifications = [...data.notifications]
  for (const role of employeeRoles) {
    if (existing?.assignments[role] === assignments[role]) continue
    const employeeId = assignments[role].employeeId
    entries.push(activity(entity, existing ? 'Employee reassigned' : 'Employee assigned', at, { role, employeeId, previousEmployeeId: existing?.assignments[role].employeeId }))
    const previousEmployeeId = existing?.assignments[role].employeeId
    if (previousEmployeeId && previousEmployeeId !== employeeId) {
      notifications.push({
        id: id(), recipient: { kind: 'employee', employeeId: previousEmployeeId }, programmeId: programme.id,
        type: 'assignmentRemoved', title: 'Programme assignment removed', message: `${name} · ${roleLabels[role]}`, createdAt: at,
      })
    }
    notifications.push({
      id: id(), recipient: { kind: 'employee', employeeId }, programmeId: programme.id, type: 'assignment',
      title: existing ? 'Programme reassigned' : 'New programme assignment', message: `${name} · ${roleLabels[role]}`, createdAt: at,
    })
  }
  for (const shooting of existing ? [] : programme.shootings) {
    entries.push(activity(entity, 'Shooting scheduled', at, { shootingId: shooting.id, scheduledAt: shooting.scheduledAt }))
  }
  return { ...data, notifications, activity: entries,
    programmes: existing ? data.programmes.map(item => item.id === programme.id ? programme : item) : [...data.programmes, programme] }
}

export function saveShooting(data: Readonly<BroadcastData>, programmeId: string, input: ShootingInput, at: string, shootingId?: string): BroadcastData {
  const programme = findProgramme(data, programmeId)
  const previous = programme.shootings.find(item => item.id === shootingId)
  if (shootingId && !previous) throw new Error('Shooting could not be found.')
  if (previous?.completedAt) throw new Error('Completed shooting records cannot be rescheduled.')
  if (productionLocked(programme) || (!previous && stages.some(stage =>
    stage !== 'shooting' && programme.production[stage].status !== 'pending',
  ))) throw new Error('This schedule change would invalidate production already recorded.')
  const next = shootingRecord(programme, input, previous?.number ?? Math.max(0, ...programme.shootings.map(item => item.number)) + 1)
  const shooting = previous ? { ...previous, ...next, id: previous.id } : next
  const production = !previous && programme.production.shooting.status === 'completed'
    ? { ...programme.production, shooting: { status: 'inProgress' as const, actor, updatedAt: at } } : programme.production
  return {
    ...data, programmes: data.programmes.map(item => item.id !== programmeId ? item : {
      ...item, production, shootings: previous ? item.shootings.map(entry => entry.id === shooting.id ? shooting : entry) : [...item.shootings, shooting],
    }),
    activity: [...data.activity, activity({ type: 'programme', id: programmeId }, previous ? 'Shooting rescheduled' : 'Shooting scheduled', at,
      { shootingId: shooting.id, scheduledAt: shooting.scheduledAt, previousScheduledAt: previous?.scheduledAt })],
  }
}

export interface PaymentInput { amountMinor: number; paidAt: string; method: string; reference?: string; notes?: string }

export function recordPayment(data: Readonly<BroadcastData>, programmeId: string, input: PaymentInput, at: string): BroadcastData {
  const programme = findProgramme(data, programmeId)
  if (programme.payment.type !== 'paid') throw new Error('This programme is non-paid.')
  validatePaymentAmount(input.amountMinor, paymentBalance(programme, data.payments, at).outstandingMinor)
  const paidAt = instant(input.paidAt)
  if (paidAt > at) throw new Error('The payment date and time cannot be in the future.')
  const transaction = {
    id: id(), programmeId, amountMinor: input.amountMinor, paidAt, method: required(input.method, 'Enter a payment method.'),
    reference: input.reference?.trim() || undefined, notes: input.notes?.trim() || undefined, recordedAt: at, recordedBy: actor,
  }
  return {
    ...data, payments: [...data.payments, transaction],
    activity: [...data.activity, activity({ type: 'programme', id: programmeId }, 'Payment received', at,
      { paymentId: transaction.id, amountMinor: input.amountMinor })],
  }
}
