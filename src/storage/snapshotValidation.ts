import { channels, stages, type BroadcastData } from '../domain/models'
import { calendarDate, utcInstant } from '../shared/validation'

type RecordValue = Record<string, unknown>
type Check = (value: unknown) => boolean

function object(value: unknown): value is RecordValue {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const text: Check = value => typeof value === 'string'
const positive: Check = value => typeof value === 'number' && Number.isSafeInteger(value) && value > 0
const instant: Check = value => typeof value === 'string' && utcInstant(value) !== null
const date: Check = value => typeof value === 'string' && calendarDate(value)
const oneOf = (...values: string[]): Check => value => typeof value === 'string' && values.includes(value)
const optional = (check: Check): Check => value => value === undefined || check(value)
const list = (check: Check): Check => value => Array.isArray(value) && value.every(check)
const shape = (fields: Record<string, Check>): Check => value =>
  object(value) && Object.entries(fields).every(([key, check]) => check(value[key]))

const roles = ['producer', 'editor', 'socialMedia']
const role = oneOf(...roles)
const channel = oneOf(...channels)
const actor: Check = value => object(value) && text(value.id) && text(value.name)
  && (value.kind === 'employee' ? optional(text)(value.code) && optional(role)(value.role)
    : value.kind === 'overall' && value.id === 'overall')

const employee = shape({
  id: text, code: text, name: text, designation: text, role, channels: list(channel),
  active: value => typeof value === 'boolean', createdAt: instant, avatarUrl: optional(text), contact: optional(text),
})
const assignment = shape({ employeeId: text, assignedAt: instant, assignedBy: actor })
const shooting = shape({
  id: text, number: positive, producerId: text, scheduledAt: instant, completedAt: optional(instant),
  completedBy: optional(actor), recordedAt: optional(instant), location: optional(text),
  notes: optional(text), completionNotes: optional(text),
})
const stage = shape({
  status: oneOf('pending', 'inProgress', 'completed'), completedAt: optional(instant), updatedAt: optional(instant),
  actor: optional(actor), publishedAt: optional(instant), urls: optional(list(text)), notes: optional(text),
  fileReference: optional(text), platform: optional(oneOf('Facebook', 'YouTube', 'Instagram', 'TikTok', 'Other')),
})
const programme = shape({
  id: text, name: text, channel, type: oneOf('Indoor', 'Outdoor'), createdAt: instant, createdBy: actor, notes: optional(text),
  assignments: shape({ producer: assignment, editor: assignment, socialMedia: assignment }),
  shootings: list(shooting), production: shape(Object.fromEntries(stages.map(key => [key, stage]))),
  payment: value => object(value) && (value.type === 'nonPaid' || (value.type === 'paid' && positive(value.agreedMinor) && date(value.dueDate))),
})
const transaction = shape({
  id: text, programmeId: text, amountMinor: positive, paidAt: instant, recordedAt: instant, recordedBy: actor,
  method: text, reference: optional(text), notes: optional(text),
})
const recipient: Check = value => object(value) && (value.kind === 'admin' || value.kind === 'overall'
  || (value.kind === 'employee' && text(value.employeeId)))
const notification = shape({
  id: text, programmeId: text, recipient, title: text, message: text, createdAt: instant, readAt: optional(instant),
  type: oneOf('assignment', 'assignmentRemoved', 'production', 'outstandingPayment', 'overduePayment'),
  dedupeKey: optional(text), resolvedAt: optional(instant),
})
const activity = shape({
  id: text, entity: shape({ id: text, type: oneOf('programme', 'employee') }),
  action: text, actor, at: instant, changes: object,
})
const sequences = shape(Object.fromEntries(roles.map(key => [key, (value: unknown) => value === 0 || positive(value)])))
const snapshot = shape({
  employees: list(employee), programmes: list(programme), payments: list(transaction),
  notifications: list(notification), activity: list(activity), employeeSequences: sequences,
})

export function isBroadcastData(value: unknown): value is BroadcastData {
  return snapshot(value)
}
