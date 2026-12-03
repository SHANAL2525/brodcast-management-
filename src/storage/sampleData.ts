import { channels, emptyBroadcastData, stages, type Actor, type EmployeeRole, type Programme, type Stage } from '../domain/models'
import { employeeCode } from '../features/employees/codes'
import { paymentBalance } from '../features/payments/balance'
import { broadcastDate } from '../shared/time'
import { stageLabels } from '../features/production/stageLabels'

const roles = ['producer', 'editor', 'socialMedia'] as const
const designations = ['Producer', 'Editor', 'Social Media Coordinator']
const names = ['Lake Country', 'Studio Sessions', 'Morning Junction', 'Island Table', 'Field Notes',
  'Coastline Diaries', 'The Weekend Desk', 'Market Stories', 'After the Headlines', 'Village Routes',
  'Soundcheck', 'City in Motion', 'Open Studio', 'Harbour Lights', 'First Light']
const overall: Actor = { kind: 'overall', id: 'overall', name: 'Overall Operations' }
const day = 86_400_000
const hour = 3_600_000

export function createSampleData(now = Date.now()) {
  const data = emptyBroadcastData()
  const instant = (offset: number) => new Date(now + offset).toISOString()
  const createdAt = instant(-30 * day)

  for (const [roleIndex, role] of roles.entries()) {
    const employeeNames = [
      ['Amaya Senel', 'Dilan Virek'], ['Nira Sadev', 'Ravin Kelum'], ['Tara Niven', 'Milan Sevith'],
    ][roleIndex] ?? []
    for (const [index, name] of employeeNames.entries()) {
      data.employees.push({
        id: `sample-${role}-${index}`, code: employeeCode(role, index + 1), name, role,
        designation: designations[roleIndex] ?? role, channels: [...channels], active: true, createdAt,
      })
    }
    data.employeeSequences[role] = employeeNames.length
  }

  for (const [index, name] of names.entries()) {
    const id = `PRG-${String(index + 1).padStart(3, '0')}`
    const record = (action: string, actor: Actor, at: string, changes: Record<string, unknown> = {}) => {
      data.activity.push({
        id: `sample-activity-${data.activity.length}`, entity: { type: 'programme', id }, action, actor, at, changes,
      })
    }
    const member = (role: EmployeeRole) => {
      const employee = data.employees.find(item => item.id === `sample-${role}-${index % 2}`)
      if (!employee) throw new Error('Sample employee is missing.')
      return employee
    }
    const actor = (role: EmployeeRole): Actor => {
      const employee = member(role)
      return { kind: 'employee', id: employee.id, name: employee.name }
    }
    const assignment = (role: EmployeeRole) => ({ employeeId: member(role).id, assignedAt: createdAt, assignedBy: overall })
    const programme: Programme = {
      id, name, channel: index % 2 === 0 ? 'APLUS TV' : 'CHANNEL ONE',
      type: index % 4 < 2 ? 'Outdoor' : 'Indoor',
      assignments: { producer: assignment('producer'), editor: assignment('editor'), socialMedia: assignment('socialMedia') },
      shootings: [],
      production: {
        shooting: { status: 'pending' }, editing: { status: 'pending' }, preview: { status: 'pending' },
        approval: { status: 'pending' }, telecastHandover: { status: 'pending' },
        socialHandover: { status: 'pending' }, socialUpload: { status: 'pending' },
      },
      payment: index % 5 === 0 ? { type: 'nonPaid' } : {
        type: 'paid', agreedMinor: 120_000_00,
        dueDate: broadcastDate(instant(index % 5 === 2 ? -2 * day : 14 * day)),
      },
      notes: index % 4 < 2 ? 'Field production with a four-shoot schedule.' : 'Studio production with a four-shoot schedule.',
      createdAt, createdBy: overall,
    }
    data.programmes.push(programme)
    record('Programme created', overall, createdAt)
    for (const role of roles) {
      const employee = member(role)
      record(`Assigned ${employee.name} as ${employee.designation}`, overall, createdAt, { employeeId: employee.id })
      data.notifications.push({
        id: `sample-assignment-${id}-${role}`, recipient: { kind: 'employee', employeeId: employee.id },
        programmeId: id, type: 'assignment', title: 'New programme assignment', message: name, createdAt,
      })
    }

    const complete = (stage: Stage, role: EmployeeRole, offset: number, notes?: string) => {
      const completedAt = instant(offset)
      const responsible = actor(role)
      programme.production[stage] = { status: 'completed', completedAt, updatedAt: completedAt, actor: responsible, notes }
      record(`${stageLabels[stage]} completed`, responsible, completedAt, { stage, notes })
    }
    const completedShoots = Math.min(index, 4)
    for (let number = 1; number <= 4; number += 1) {
      const completed = number <= completedShoots
      const scheduledOffset = completed ? (number - 10) * day : number * day
      const completedAt = completed ? instant(scheduledOffset + hour) : undefined
      const producer = actor('producer')
      programme.shootings.push({
        id: `${id}-shoot-${number}`, number, producerId: producer.id,
        scheduledAt: instant(scheduledOffset), completedAt, completedBy: completed ? producer : undefined,
        location: programme.type === 'Indoor' ? 'Studio A' : 'Field location',
      })
      if (completedAt) record(`Shooting ${number} completed`, producer, completedAt, { shootingNumber: number })
    }
    if (completedShoots === 4) complete('shooting', 'producer', -6 * day + hour)
    if (index === 4) {
      programme.production.editing = { status: 'inProgress', actor: actor('editor'), updatedAt: instant(-4 * day) }
      record('Editing started', actor('editor'), instant(-4 * day), { stage: 'editing' })
    }
    if (index >= 5) complete('editing', 'editor', -4 * day)
    if (index >= 6) complete('preview', 'producer', -3 * day)
    if (index === 6) {
      const at = instant(-3 * day + hour)
      const notes = 'Adjust the closing sequence and resubmit for preview.'
      record('Corrections requested', actor('producer'), at, { stage: 'editing', notes })
      programme.production.editing = { status: 'pending', updatedAt: at, actor: actor('producer'), notes }
      programme.production.preview = { status: 'pending', updatedAt: at }
    }
    if (index >= 7) complete('approval', 'producer', -2 * day)
    if (index === 8 || index >= 10) complete('telecastHandover', 'producer', -day)
    if (index >= 9) complete('socialHandover', 'producer', -day + hour)
    if (index === 9 || index >= 11) {
      complete('socialUpload', 'socialMedia', -day + 2 * hour)
      programme.production.socialUpload.publishedAt = instant(-day + 2 * hour)
    }

    if (programme.payment.type === 'paid' && [1, 3].includes(index % 5)) {
      const amounts = index % 5 === 3 ? [50_000_00, 70_000_00] : [40_000_00]
      for (const [transactionIndex, amountMinor] of amounts.entries()) {
        const at = instant((-12 + transactionIndex) * day)
        const transactionId = `sample-payment-${id}-${transactionIndex + 1}`
        data.payments.push({
          id: transactionId, programmeId: id, amountMinor, paidAt: at, recordedAt: at,
          method: 'Bank transfer', reference: `TR-${id}-${transactionIndex + 1}`, recordedBy: overall,
        })
        record('Payment received', overall, at, { amountMinor, transactionId })
      }
    }
    const balance = paymentBalance(programme, data.payments, instant(0))
    if (balance.outstandingMinor > 0) {
      const overdue = balance.status === 'overdue'
      data.notifications.push({
        id: `sample-payment-alert-${id}`, recipient: { kind: 'admin' }, programmeId: id,
        type: overdue ? 'overduePayment' : 'outstandingPayment',
        title: overdue ? 'Payment overdue' : 'Payment outstanding', message: name,
        createdAt: instant(-hour), readAt: index % 3 === 0 ? instant(0) : undefined,
      })
    }
    const latestStage = [...stages].reverse().find(stage => programme.production[stage].status === 'completed')
    const completedAt = latestStage && programme.production[latestStage].completedAt
    if (latestStage && completedAt) {
      data.notifications.push({
        id: `sample-production-alert-${id}`, recipient: { kind: 'admin' }, programmeId: id, type: 'production',
        title: `${stageLabels[latestStage]} completed`, message: name, createdAt: completedAt,
        readAt: index % 2 === 0 ? instant(0) : undefined,
      })
    }
  }
  return data
}
