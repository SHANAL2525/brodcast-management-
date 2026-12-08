import { describe, expect, it } from 'vitest'
import type { Notification } from '../../domain/models'
import { createSampleData } from '../../storage/sampleData'
import { addDays, calendarDays, scheduleEvents, shiftCalendar } from './calendar'
import { markOverallRead, messageCategory, messageGroup } from './inbox'

describe('shooting calendar', () => {
  it('keeps Monday through Sunday in the grid and handles leap months', () => {
    expect(calendarDays('2028-02-20', 'month')[0]).toBe('2028-01-31')
    expect(calendarDays('2028-02-20', 'month').at(-1)).toBe('2028-03-05')
    expect(calendarDays('2028-02-20', 'week')).toEqual(Array.from({ length: 7 }, (_, index) => addDays('2028-02-14', index)))
    expect(calendarDays('2028-02-20', 'day')).toEqual(['2028-02-20'])
    expect(shiftCalendar('2028-01-31', 'month', 1)).toBe('2028-02-29')
    expect(shiftCalendar('2028-03-02', 'week', -1)).toBe('2028-02-24')
  })

  it('keeps every shooting at the Colombo date boundary and distinguishes status', () => {
    const now = '2026-12-09T18:35:00.000Z'
    const programme = createSampleData(Date.parse(now)).programmes[0]!
    const shoots = programme.shootings
    const scheduledAt = ['2026-12-09T18:29:00.000Z', '2026-12-09T18:30:00.000Z', '2026-12-09T18:40:00.000Z']
    const records = scheduledAt.map((at, index) => ({ ...shoots[index]!, scheduledAt: at, completedAt: index === 0 ? now : undefined }))
    const events = scheduleEvents([{ ...programme, shootings: records }], now)
    expect(events.map(({ date, status }) => [date, status])).toEqual([
      ['2026-12-09', 'completed'], ['2026-12-10', 'missed'], ['2026-12-10', 'upcoming'],
    ])
    expect(new Set(events.map(event => event.shooting.id)).size).toBe(3)
  })
})

describe('management inbox', () => {
  const at = '2026-12-09T18:31:00.000Z'
  const notice: Notification = {
    id: 'production', type: 'production', recipient: { kind: 'overall' },
    title: 'Shooting completed', message: 'Test programme', programmeId: 'PRG-001', createdAt: at,
  }

  it('groups messages by Colombo day and classifies supported notifications', () => {
    expect(messageGroup(notice, '2026-12-10')).toBe('Today')
    expect(messageGroup({ ...notice, createdAt: '2026-12-09T18:29:00.000Z' }, '2026-12-10')).toBe('Yesterday')
    expect(messageGroup(notice, '2026-12-13')).toBe('Earlier')
    expect(messageCategory(notice)).toBe('shooting')
    expect(messageCategory({ ...notice, title: 'Programme production completed' })).toBe('production')
    expect(messageCategory({ ...notice, type: 'overduePayment' })).toBe('payment')
  })

  it('only marks personal Overall messages as read, including when marking all', () => {
    const data = createSampleData(Date.parse(at))
    const admin: Notification = { ...notice, id: 'admin', recipient: { kind: 'admin' } }
    const snapshot = { ...data, notifications: [notice, admin] }
    expect(markOverallRead(snapshot, at, admin.id)).toBe(snapshot)
    const updated = markOverallRead(snapshot, at)
    expect(updated.notifications[0]?.readAt).toBe(at)
    expect(updated.notifications[1]).toBe(admin)
    expect(markOverallRead(updated, at)).toBe(updated)
  })
})
