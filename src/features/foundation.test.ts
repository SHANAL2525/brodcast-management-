import { describe, expect, it } from 'vitest'
import type { Actor, Employee, Programme } from '../domain/models'
import { broadcastDate } from '../shared/time'
import { employeeCode } from './employees/codes'
import { paymentBalance, validatePaymentAmount } from './payments/balance'
import { assignedProgrammes, makeAssignment } from './programmes/assignments'
import { productionComplete, shootingProgress } from './production/progress'

const instant = '2026-12-04T18:30:00.000Z'
const actor: Actor = { kind: 'overall', id: 'overall', name: 'Overall' }
const producer: Employee = {
  id: 'producer-id', code: 'PRD-001', name: 'Fictional Producer', designation: 'Producer',
  role: 'producer', channels: ['APLUS TV'], active: true, createdAt: instant,
}
const completed = { status: 'completed', completedAt: instant, actor } as const
const programme: Programme = {
  id: 'programme-1', name: 'Travel Lanka', channel: 'APLUS TV', type: 'Outdoor',
  assignments: {
    producer: { employeeId: producer.id, assignedAt: instant, assignedBy: actor },
    editor: { employeeId: 'editor-id', assignedAt: instant, assignedBy: actor },
    socialMedia: { employeeId: 'social-id', assignedAt: instant, assignedBy: actor },
  },
  shootings: [
    { id: 'shoot-1', number: 1, producerId: producer.id, scheduledAt: instant, completedAt: instant },
    { id: 'shoot-2', number: 2, producerId: producer.id, scheduledAt: instant, completedAt: instant },
  ],
  production: {
    shooting: completed, editing: completed, preview: completed, approval: completed,
    telecastHandover: completed, socialHandover: completed, socialUpload: completed,
  },
  payment: { type: 'paid', agreedMinor: 150_000, dueDate: '2026-12-04' },
  createdAt: instant, createdBy: actor,
}

describe('broadcast domain foundations', () => {
  it('creates assignment metadata and finds programmes by stable internal ID', () => {
    expect(makeAssignment([producer], producer.id, 'producer', 'APLUS TV', actor, instant))
      .toEqual(programme.assignments.producer)
    expect(assignedProgrammes([programme], producer.id)).toEqual([programme])
    expect(assignedProgrammes([programme], producer.code)).toEqual([])
  })

  it('rejects inactive and incompatible assignments', () => {
    expect(() => makeAssignment([{ ...producer, active: false }], producer.id, 'producer', 'APLUS TV', actor, instant)).toThrow()
    expect(() => makeAssignment([producer], producer.id, 'editor', 'APLUS TV', actor, instant)).toThrow()
    expect(() => makeAssignment([producer], producer.id, 'producer', 'CHANNEL ONE', actor, instant)).toThrow()
  })

  it('formats permanent codes using the role and persisted sequence', () => {
    expect(employeeCode('producer', 1)).toBe('PRD-001')
    expect(employeeCode('editor', 1)).toBe('EDT-001')
    expect(employeeCode('socialMedia', 1000)).toBe('SMD-1000')
  })

  it('counts separate shootings on the same schedule and requires all to be done', () => {
    expect(shootingProgress(programme)).toEqual({ completed: 2, planned: 2, done: true })
    const inProgress = { ...programme, shootings: programme.shootings.map(shooting =>
      shooting.number === 2 ? { ...shooting, completedAt: undefined } : shooting,
    ) }
    expect(shootingProgress(inProgress)).toEqual({ completed: 1, planned: 2, done: false })
    expect(productionComplete(inProgress)).toBe(false)
    expect(productionComplete({ ...programme, shootings: [] })).toBe(false)
  })

  it('keeps production completion independent of payment and uses the Colombo due date', () => {
    expect(productionComplete(programme)).toBe(true)
    expect(broadcastDate(instant)).toBe('2026-12-05')
    expect(paymentBalance(programme, [], '2026-12-04T18:29:59.000Z').status).toBe('unpaid')
    expect(paymentBalance(programme, [], instant)).toEqual({
      receivedMinor: 0, outstandingMinor: 150_000, status: 'overdue',
    })
  })

  it('calculates transaction balances and rejects invalid amounts and overpayments', () => {
    const payment = {
      id: 'payment-1', programmeId: programme.id, amountMinor: 50_000,
      paidAt: instant, method: 'Transfer', recordedBy: actor, recordedAt: instant,
    }
    expect(paymentBalance(programme, [payment], instant).outstandingMinor).toBe(100_000)
    expect(paymentBalance(programme, [{ ...payment, amountMinor: 150_000 }], instant).status).toBe('paid')
    expect(paymentBalance({ ...programme, payment: { type: 'nonPaid' } }, [], instant).status).toBe('nonPaid')
    expect(() => validatePaymentAmount(0, 100_000)).toThrow()
    expect(() => validatePaymentAmount(-1, 100_000)).toThrow()
    expect(() => validatePaymentAmount(100_001, 100_000)).toThrow()
    expect(() => validatePaymentAmount(100_000, 100_000)).not.toThrow()
  })
})
