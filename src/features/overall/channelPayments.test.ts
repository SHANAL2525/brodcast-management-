import { describe, expect, it } from 'vitest'
import type { Notification } from '../../domain/models'
import { dashboardStatistics } from '../admin/monitoring'
import { personalTasks, programmesFor, markPersonalRead } from '../employees/personal'
import { notificationsFor } from '../notifications/recipients'
import { paymentBalance } from '../payments/balance'
import { scopeBroadcastData } from '../../state/channelData'
import { createChannelPreference, channelPreferenceKey } from '../../state/channelPreference'
import { createSampleData } from '../../storage/sampleData'
import { scheduleEvents } from './calendar'
import { minorUnits } from './format'
import { markOverallRead } from './inbox'
import { recordPayment } from './operations'
import { refreshPaymentAlerts } from './paymentAlerts'
import { collectionPercent, collectionTotals, paymentRows, remainingAmountInput, selectPaymentRows } from './paymentCollections'

const now = '2026-12-08T08:00:00.000Z'

describe('global channel views', () => {
  it('defaults to both and restores the preference without touching the workspace snapshot', () => {
    const values = new Map([['broadcast-management', 'existing snapshot']])
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) } }
    const preference = createChannelPreference(() => storage)
    expect(preference.getState().scope).toBe('both')
    preference.getState().select('CHANNEL ONE')
    expect(createChannelPreference(() => storage).getState().scope).toBe('CHANNEL ONE')
    expect(values.get('broadcast-management')).toBe('existing snapshot')
    values.set(channelPreferenceKey, 'Other')
    expect(createChannelPreference(() => storage).getState().scope).toBe('both')
    expect(createChannelPreference(() => { throw new Error('Blocked') }).getState().scope).toBe('both')
  })

  it('scopes dashboard, calendar and activity records by programme channel', () => {
    const original = createSampleData(Date.parse(now))
    const aplus = scopeBroadcastData(original, 'APLUS TV')
    const channelOne = scopeBroadcastData(original, 'CHANNEL ONE')
    expect(aplus.programmes.every(programme => programme.channel === 'APLUS TV')).toBe(true)
    expect(channelOne.programmes.every(programme => programme.channel === 'CHANNEL ONE')).toBe(true)
    expect(dashboardStatistics(aplus, now).total + dashboardStatistics(channelOne, now).total).toBe(original.programmes.length)
    expect(dashboardStatistics(aplus, now).completed + dashboardStatistics(channelOne, now).completed).toBe(dashboardStatistics(original, now).completed)
    expect(scheduleEvents(aplus.programmes, now).every(event => event.programme.channel === 'APLUS TV')).toBe(true)
    const originalIds = original.programmes.map(programme => programme.id)
    expect(channelOne.activity.filter(item => item.entity.type === 'programme').every(item => channelOne.programmes.some(programme => programme.id === item.entity.id))).toBe(true)
    expect(scopeBroadcastData(original, 'both')).toBe(original)
    expect(original.programmes.map(programme => programme.id)).toEqual(originalIds)
  })

  it('counts a dual-channel employee once and limits workload to their assignments', () => {
    const original = createSampleData(Date.parse(now))
    const producer = original.employees.find(item => item.role === 'producer')!
    const sample = original.programmes.find(item => item.channel === 'CHANNEL ONE')!
    const workspace = {
      ...original,
      programmes: original.programmes.map(item => item.id === sample.id ? { ...item, assignments: {
        ...item.assignments, producer: { ...item.assignments.producer, employeeId: producer.id },
      }} : item),
    }
    const both = scopeBroadcastData(workspace, 'both')
    const one = scopeBroadcastData(workspace, 'CHANNEL ONE')
    const aplus = scopeBroadcastData(workspace, 'APLUS TV')
    expect(both.employees.filter(employee => employee.id === producer.id)).toHaveLength(1)
    expect(one.employees).toContain(producer)
    expect(aplus.employees).toContain(producer)
    const workload = (data: typeof workspace) => programmesFor(data, producer).flatMap(programme => personalTasks(programme, producer))
    expect(workload(one).length).toBeGreaterThan(0)
    expect(workload(aplus).length).toBeGreaterThan(0)
    expect(workload(both).length).toBe(workload(one).length + workload(aplus).length)
    expect(programmesFor(one, { ...producer, channels: ['APLUS TV'] })).toEqual([])
    expect(programmesFor(one, producer).every(item => item.assignments.producer.employeeId === producer.id)).toBe(true)
  })

  it('keeps global notices, filters recipient counts, and leaves hidden notices unread after bulk actions', () => {
    const original = createSampleData(Date.parse(now))
    const a = original.programmes.find(item => item.channel === 'APLUS TV')!
    const b = original.programmes.find(item => item.channel === 'CHANNEL ONE')!
    const message = (id: string, programmeId: string, recipient: Notification['recipient']): Notification => ({
      id, programmeId, recipient, title: 'Test', message: 'Fictional notice', type: 'production', createdAt: now,
    })
    const overall = { kind: 'overall' } as const
    const personal = { kind: 'employee', employeeId: original.employees[0]!.id } as const
    const data = { ...original, notifications: [message('a', a.id, overall), message('b', b.id, overall), message('global', '', overall),
      message('my-a', a.id, personal), message('my-b', b.id, personal)] }
    const scoped = scopeBroadcastData(data, 'APLUS TV')
    expect(notificationsFor(scoped.notifications, overall).map(item => item.id)).toEqual(['a', 'global'])
    expect(notificationsFor(scoped.notifications, personal).map(item => item.id)).toEqual(['my-a'])
    const visible = new Set(scoped.notifications.map(item => item.id))
    const marked = markPersonalRead(markOverallRead(data, now, undefined, visible), personal.employeeId, now, undefined, visible)
    expect(marked.notifications.filter(item => item.readAt).map(item => item.id)).toEqual(['a', 'global', 'my-a'])
  })
})

describe('scoped payment collections', () => {
  it('sums records once and calculates zero-safe collection percentages', () => {
    const data = refreshPaymentAlerts(createSampleData(Date.parse(now)), now)
    const a = collectionTotals(paymentRows(scopeBroadcastData(data, 'APLUS TV'), now))
    const b = collectionTotals(paymentRows(scopeBroadcastData(data, 'CHANNEL ONE'), now))
    const both = collectionTotals(paymentRows(data, now))
    for (const metric of ['expected', 'received', 'remaining', 'overdue'] as const) {
      expect(both[metric]).toBe(a[metric] + b[metric])
    }
    expect(both.expected - both.received).toBe(both.remaining)
    expect(collectionPercent(30_00, 100_00)).toBe(30)
    expect(collectionPercent(0, 0)).toBe(0)
    expect(collectionPercent(1_00, 0)).toBe(0)
  })

  it('defaults to collectible balances, puts overdue first and keeps completed and non-paid histories accessible', () => {
    const data = createSampleData(Date.parse(now))
    const rows = paymentRows(data, now)
    const collect = selectPaymentRows(rows, 'collect', '', now)
    expect(collect.length).toBeGreaterThan(0)
    expect(collect.every(row => row.balance.outstandingMinor > 0)).toBe(true)
    expect(collect[0]?.balance.status).toBe('overdue')
    const partial = selectPaymentRows(rows, 'collect', 'partial', now)
    expect(partial.length).toBeGreaterThan(0)
    expect(partial.every(row => row.balance.receivedMinor > 0 && row.balance.outstandingMinor > 0)).toBe(true)
    expect(selectPaymentRows(rows, 'paid', '', now).every(row => row.balance.status === 'paid')).toBe(true)
    expect(selectPaymentRows(rows, 'nonPaid', '', now).every(row => row.balance.status === 'nonPaid')).toBe(true)
    expect(selectPaymentRows(rows, 'all', '', now)).toHaveLength(rows.length)
  })

  it('fills the exact remaining amount and settles the selected balance with existing validation', () => {
    const data = refreshPaymentAlerts(createSampleData(Date.parse(now)), now)
    const row = selectPaymentRows(paymentRows(data, now), 'overdue', '', now)[0]!
    const exact = minorUnits(remainingAmountInput(row.balance.outstandingMinor))
    expect(minorUnits(remainingAmountInput(100_01))).toBe(100_01)
    expect(exact).toBe(row.balance.outstandingMinor)
    const fields = { amountMinor: exact, paidAt: now, method: 'Cash' }
    expect(() => recordPayment(data, row.programme.id, { ...fields, amountMinor: exact + 1 }, now)).toThrow()
    expect(() => recordPayment(data, row.programme.id, { ...fields, amountMinor: 0 }, now)).toThrow()
    const updated = refreshPaymentAlerts(recordPayment(data, row.programme.id, fields, now), now)
    expect(paymentBalance(row.programme, updated.payments, now).outstandingMinor).toBe(0)
    expect(updated.notifications.filter(item => item.programmeId === row.programme.id && item.type === 'overduePayment').every(item => item.resolvedAt)).toBe(true)
    expect(updated.payments).toHaveLength(data.payments.length + 1)
  })
})
