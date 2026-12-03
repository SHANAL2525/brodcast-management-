export const channels = ['APLUS TV', 'CHANNEL ONE'] as const
export type Channel = typeof channels[number]
export type EmployeeRole = 'producer' | 'editor' | 'socialMedia'
export type Actor =
  | { kind: 'overall'; id: 'overall'; name: string }
  | { kind: 'employee'; id: string; name: string; code?: string; role?: EmployeeRole }

export interface Employee {
  id: string
  code: string
  name: string
  avatarUrl?: string
  contact?: string
  designation: string
  role: EmployeeRole
  channels: Channel[]
  active: boolean
  createdAt: string
}

export const stages = [
  'shooting', 'editing', 'preview', 'approval', 'telecastHandover',
  'socialHandover', 'socialUpload',
] as const
export type Stage = typeof stages[number]

export interface StageRecord {
  status: 'pending' | 'inProgress' | 'completed'
  updatedAt?: string
  completedAt?: string
  actor?: Actor
  notes?: string
  fileReference?: string
  platform?: 'Facebook' | 'YouTube' | 'Instagram' | 'TikTok' | 'Other'
  publishedAt?: string
  urls?: string[]
}

export interface Shooting {
  id: string
  number: number
  producerId: string
  scheduledAt: string
  completedAt?: string
  completedBy?: Actor
  recordedAt?: string
  completionNotes?: string
  location?: string
  notes?: string
}

export interface Assignment {
  employeeId: string
  assignedAt: string
  assignedBy: Actor
}

export interface Programme {
  id: string
  name: string
  channel: Channel
  type: 'Indoor' | 'Outdoor'
  assignments: Record<EmployeeRole, Assignment>
  shootings: Shooting[]
  production: Record<Stage, StageRecord>
  payment: { type: 'nonPaid' } | { type: 'paid'; agreedMinor: number; dueDate: string }
  notes?: string
  createdAt: string
  createdBy: Actor
}

export interface PaymentTransaction {
  id: string
  programmeId: string
  amountMinor: number
  paidAt: string
  method: string
  reference?: string
  recordedBy: Actor
  recordedAt: string
  notes?: string
}

export type NotificationRecipient =
  | { kind: 'admin' | 'overall' }
  | { kind: 'employee'; employeeId: string }

export interface Notification {
  id: string
  recipient: NotificationRecipient
  programmeId: string
  type: 'assignment' | 'assignmentRemoved' | 'production' | 'outstandingPayment' | 'overduePayment'
  title: string
  message: string
  createdAt: string
  readAt?: string
  dedupeKey?: string
  resolvedAt?: string
}

export interface ActivityEntry {
  id: string
  entity: { type: 'programme' | 'employee'; id: string }
  action: string
  actor: Actor
  at: string
  changes: Record<string, unknown>
}

export interface BroadcastData {
  employees: Employee[]
  programmes: Programme[]
  payments: PaymentTransaction[]
  notifications: Notification[]
  activity: ActivityEntry[]
  employeeSequences: Record<EmployeeRole, number>
}

export function emptyBroadcastData(): BroadcastData {
  return {
    employees: [], programmes: [], payments: [], notifications: [], activity: [],
    employeeSequences: { producer: 0, editor: 0, socialMedia: 0 },
  }
}
