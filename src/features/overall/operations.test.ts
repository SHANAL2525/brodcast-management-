import { describe, expect, it } from 'vitest'
import { emptyBroadcastData, type Employee } from '../../domain/models'
import { createSampleData } from '../../storage/sampleData'
import { createBroadcastStorage } from '../../storage/broadcastStorage'
import { paymentBalance } from '../payments/balance'
import { colomboInstant, lkr, localInput, minorUnits } from './format'
import { recordPayment, saveEmployee, saveProgramme, saveShooting, type ProgrammeInput } from './operations'
import { refreshPaymentAlerts } from './paymentAlerts'

const clock = '2026-12-04T12:00:00.000Z'
const sample = createSampleData(Date.parse(clock))
const profile = { name: 'Test Employee', designation: 'Producer', role: 'producer', active: true, channels: ['APLUS TV'] } as const
const employeeInput = { ...profile, channels: [...profile.channels] }
const input: ProgrammeInput = {
  name: 'Field Test', channel: 'APLUS TV', type: 'Outdoor',
  team: { producer: 'sample-producer-0', editor: 'sample-editor-0', socialMedia: 'sample-socialMedia-0' },
  payment: { type: 'paid', agreedMinor: 100_000, dueDate: '2026-12-10' },
}
const schedule = [{ scheduledAt: '2026-12-15T04:00:00.000Z' }]

describe('Overall operations', () => {
  it('allocates permanent employee identities across edits, deactivation and reload', () => {
    let raw: string | null = null
    const storage = createBroadcastStorage(() => ({ getItem: () => raw, setItem: (_key, next) => { raw = next } }))
    const created = saveEmployee(emptyBroadcastData(), employeeInput, clock)
    const employee = created.employees[0] as Employee
    const edited = saveEmployee(created, { ...employeeInput, name: 'New Name', active: false, contact: 'desk@example.test' }, clock, employee.id)
    storage.save(edited)
    const restarted = saveEmployee(storage.load(), employeeInput, clock)
    expect(restarted.employees.map(item => item.code)).toEqual(['PRD-001', 'PRD-002'])
    expect(restarted.employees[0]).toMatchObject({ id: employee.id, active: false, contact: 'desk@example.test' })
    expect(restarted.activity.map(entry => entry.action)).toEqual(['Employee created', 'Employee deactivated', 'Employee created'])
  })

  it('rejects profile changes that invalidate assignments and excludes inactive new assignees', () => {
    const original = sample.employees.find(item => item.id === input.team.producer) as Employee
    expect(() => saveEmployee(sample, { ...original, role: 'editor' }, clock, original.id)).toThrow('Reassign')
    const disabled = saveEmployee(sample, { ...original, active: false }, clock, original.id)
    expect(() => saveProgramme(disabled, input, clock, undefined, schedule)).toThrow('active employee')
  })

  it('creates the programme, schedules and notifications together and updates upcoming assignments on edit', () => {
    const created = saveProgramme(sample, input, clock, undefined, schedule)
    const programme = created.programmes.at(-1)!
    expect(programme.shootings[0]?.producerId).toBe(input.team.producer)
    expect(created.notifications.slice(-3).every(item => item.programmeId === programme.id && item.type === 'assignment')).toBe(true)
    const edited = saveProgramme(created, { ...input, team: { ...input.team, producer: 'sample-producer-1' } }, clock, programme.id)
    expect(edited.programmes.at(-1)?.shootings[0]?.producerId).toBe('sample-producer-1')
    expect(edited.notifications.length).toBe(created.notifications.length + 2)
    expect(edited.notifications.at(-2)?.type).toBe('assignmentRemoved')
    expect(edited.activity.at(-1)?.action).toBe('Employee reassigned')
  })

  it('rejects rescheduling completed sessions and invalidating advanced production', () => {
    const approved = sample.programmes.find(item => item.production.approval.status === 'completed')!
    expect(() => saveShooting(sample, approved.id, schedule[0]!, clock)).toThrow('invalidate')
    expect(() => saveShooting(sample, approved.id, schedule[0]!, clock, approved.shootings[0]?.id)).toThrow('Completed shooting')
    const first = sample.programmes[0]!
    const changed = saveShooting(sample, first.id, schedule[0]!, clock, first.shootings[0]?.id)
    expect(changed.programmes[0]?.shootings[0]).toMatchObject({ id: first.shootings[0]?.id, scheduledAt: schedule[0]?.scheduledAt })
  })

  it('records payments up to the balance and prevents reducing agreed terms below the amount received', () => {
    const created = saveProgramme(sample, input, clock, undefined, schedule)
    const programme = created.programmes.at(-1)!
    const transaction = { amountMinor: 40_000, paidAt: clock, method: 'Cash', reference: 'R-01' }
    const partial = recordPayment(created, programme.id, transaction, clock)
    expect(paymentBalance(programme, partial.payments, clock).outstandingMinor).toBe(60_000)
    expect(() => recordPayment(partial, programme.id, { ...transaction, amountMinor: 60_001 }, clock)).toThrow('exceeds')
    expect(() => saveProgramme(partial, { ...input, payment: { type: 'nonPaid' } }, clock, programme.id)).toThrow('payments received')
    const final = recordPayment(partial, programme.id, { ...transaction, amountMinor: 60_000 }, clock)
    expect(paymentBalance(programme, final.payments, clock).status).toBe('paid')
    expect(final.programmes.find(item => item.id === programme.id)?.production).toBe(programme.production)
    expect(final.activity.at(-1)?.action).toBe('Payment received')
  })

  it('rejects team changes after final approval while preserving permitted edits', () => {
    const approved = sample.programmes.find(item => item.production.approval.status === 'completed')!
    const team = {
      producer: approved.assignments.producer.employeeId, editor: approved.assignments.editor.employeeId,
      socialMedia: approved.assignments.socialMedia.employeeId,
    }
    const fields = { ...input, type: approved.type, channel: approved.channel, payment: approved.payment, team }
    const otherProducer = sample.employees.find(employee => employee.role === 'producer' && employee.id !== team.producer)!
    expect(() => saveProgramme(sample, { ...fields, team: { ...team, producer: otherProducer.id } }, clock, approved.id)).toThrow('after approval')
    const revised = saveProgramme(sample, fields, clock, approved.id).programmes.find(item => item.id === approved.id)
    expect(revised?.production).toBe(approved.production)
  })

  it('rejects impossible dates, invalid avatars, missing references, and invalid financial inputs', () => {
    expect(() => saveEmployee(sample, { ...employeeInput, avatarUrl: 'https://' }, clock)).toThrow('avatar URL')
    expect(() => saveEmployee(sample, { ...employeeInput, avatarUrl: 'https://name:secret@example.test' }, clock)).toThrow('avatar URL')
    expect(() => saveProgramme(sample, input, clock)).toThrow('at least one')
    expect(() => saveProgramme(sample, { ...input, team: { ...input.team, producer: '' } }, clock, undefined, schedule)).toThrow('active employee')
    expect(() => saveShooting(sample, 'missing', schedule[0]!, clock)).toThrow('could not be found')
    expect(() => saveShooting(sample, sample.programmes[0]!.id, { scheduledAt: '2026-02-30T12:00:00.000Z' }, clock)).toThrow('valid date')
    expect(() => recordPayment(sample, sample.programmes[0]!.id, { amountMinor: 1, paidAt: clock, method: 'Cash' }, clock)).toThrow('non-paid')
    const paid = sample.programmes.find(programme => programme.payment.type === 'paid')!
    for (const amountMinor of [0, -1]) {
      expect(() => recordPayment(sample, paid.id, { amountMinor, paidAt: clock, method: 'Cash' }, clock)).toThrow('positive payment')
    }
  })

  it('creates recipient-specific payment alerts once per balance status and deadline', () => {
    const created = saveProgramme(sample, input, clock, undefined, schedule)
    const programme = created.programmes.at(-1)!
    const checked = refreshPaymentAlerts(created, clock)
    expect(checked.notifications.filter(item => item.programmeId === programme.id && item.type === 'outstandingPayment')
      .map(item => item.recipient.kind)).toEqual(['admin', 'overall'])
    expect(refreshPaymentAlerts(checked, clock)).toBe(checked)
    const overdue = refreshPaymentAlerts(checked, '2026-12-12T12:00:00.000Z')
    expect(overdue.notifications.filter(item => item.programmeId === programme.id && item.type === 'overduePayment')).toHaveLength(2)
  })

  it('converts Sri Lanka inputs and minor units without rounding', () => {
    expect(colomboInstant('2026-12-15T09:30')).toBe('2026-12-15T04:00:00.000Z')
    expect(localInput('2026-12-15T04:00:00.000Z')).toBe('2026-12-15T09:30')
    expect(() => colomboInstant('2026-02-30T09:30')).toThrow('valid date')
    expect(minorUnits('100.05')).toBe(10005)
    expect(lkr(Number.MAX_SAFE_INTEGER)).toMatch(/90,071,992,547,409\.91$/)
    expect(() => minorUnits('100.005')).toThrow('two decimal places')
  })
})
