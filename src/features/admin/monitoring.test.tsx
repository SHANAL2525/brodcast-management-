import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { stages } from '../../domain/models'
import { createBroadcastStorage, storageKey } from '../../storage/broadcastStorage'
import { createSampleData } from '../../storage/sampleData'
import { notificationsFor } from '../notifications/recipients'
import { shootingProgress } from '../production/progress'
import { NotificationPanel } from './NotificationPanel'
import { ProgrammeDetailDrawer } from './ProgrammeDetailDrawer'
import { ProgrammeMatrix } from './ProgrammeMatrix'
import { dashboardStatistics, emptyFilters, filterProgrammes, markAdminNotificationRead, paymentWarning, stageComplete } from './monitoring'

const now = '2026-12-04T12:00:00.000Z'
const data = createSampleData(Date.parse(now))
const find = (id: string) => {
  const programme = data.programmes.find(item => item.id === id)
  if (!programme) throw new Error(`Missing sample programme ${id}`)
  return programme
}
const empty = () => {}

describe('Admin monitoring', () => {
  it('derives shooting progress and stage indicators independently', () => {
    expect(data.programmes.slice(0, 5).map(item => shootingProgress(item).completed)).toEqual([0, 1, 2, 3, 4])
    const telecast = find('PRG-009')
    const social = find('PRG-010')
    expect(stageComplete(telecast, 'telecastHandover')).toBe(true)
    expect(stageComplete(telecast, 'socialHandover')).toBe(false)
    expect(stageComplete(social, 'telecastHandover')).toBe(false)
    expect(stageComplete(social, 'socialUpload')).toBe(true)

    const markup = renderToStaticMarkup(<ProgrammeMatrix programmes={[find('PRG-003'), telecast]}
      payments={data.payments} now={now} openProgramme={empty} />)
    expect(markup).toContain('Shooting: 2/4, incomplete')
    expect(markup).toContain('Shooting: 4/4, completed')
    expect(markup).toContain('bg-red-700 text-white')
    expect(markup).toContain('border-neutral-300 bg-white')
    expect(markup).toContain('aria-label="Payment overdue"')
    expect(markup).not.toContain('LKR')
  })

  it('filters programmes and calculates summary and payment warnings from data', () => {
    expect(filterProgrammes(data.programmes, { ...emptyFilters, search: '  PRG-001  ' })).toEqual([find('PRG-001')])
    expect(filterProgrammes(data.programmes, { ...emptyFilters, channel: 'APLUS TV', type: 'Indoor', status: 'complete' })
      .map(item => item.id)).toEqual(['PRG-015'])
    expect(dashboardStatistics(data, now)).toEqual({ total: 15, active: 11, completed: 4, alerts: 9 })
    expect(paymentWarning(find('PRG-001'), data.payments, now)).toBeNull()
    expect(paymentWarning(find('PRG-004'), data.payments, now)).toBeNull()
    expect(paymentWarning(find('PRG-002'), data.payments, now)).toBe('Payment outstanding')
    expect(paymentWarning(find('PRG-003'), data.payments, now)).toBe('Payment overdue')
  })

  it('renders a read-only drawer with five tabs and assignment details', () => {
    const markup = renderToStaticMarkup(<ProgrammeDetailDrawer programme={find('PRG-001')} data={data} now={now} onClose={empty} />)
    expect(markup.match(/role="tab"/g)).toHaveLength(5)
    expect(markup).toContain('Shooting Records')
    expect(markup).toContain('PRD-001')
    expect(markup).toContain('PRG-001')
    expect(markup).not.toMatch(/<input|<select|<form|Save changes|Edit programme/)
  })

  it('displays persisted inbox counts and marks only Admin notifications read', () => {
    const list = notificationsFor(data.notifications, { kind: 'admin' })
    const unread = list.filter(item => !item.readAt)
    const target = unread[0]
    const employee = data.notifications.find(item => item.recipient.kind === 'employee')
    if (!target || !employee) throw new Error('Expected seeded notifications')
    const markup = renderToStaticMarkup(<NotificationPanel notifications={list} markRead={empty}
      openProgramme={empty} onClose={empty} saveError={null} programmeIds={new Set(data.programmes.map(item => item.id))} />)
    expect(markup).toContain(`${unread.length} unread`)
    expect(markup).toContain('Open programme')
    expect(markup).toContain('Payment overdue')
    expect(markup).toContain(' completed')
    expect(markAdminNotificationRead(data, employee.id, now)).toBe(data)
    const updated = markAdminNotificationRead(data, target.id, now)
    expect(notificationsFor(updated.notifications, { kind: 'admin' }).filter(item => !item.readAt)).toHaveLength(unread.length - 1)
    expect(updated.programmes).toBe(data.programmes)
    expect(markAdminNotificationRead(updated, target.id, now)).toBe(updated)
  })
})

describe('sample workspace', () => {
  it('preserves data across loads and never seeds over an existing snapshot', () => {
    const records = new Map<string, string>()
    let initializations = 0
    const storage = createBroadcastStorage(() => ({
      getItem: key => records.get(key) ?? null,
      setItem: (key, value) => { records.set(key, value) },
    }), () => {
      initializations += 1
      return data
    })
    expect(storage.load().programmes).toHaveLength(15)
    const saved = { ...storage.load(), programmes: [{ ...find('PRG-001'), name: 'Existing content' }] }
    storage.save(saved)
    expect(storage.load()).toEqual(JSON.parse(JSON.stringify(saved)))
    expect(initializations).toBe(1)
    expect(records.has(storageKey)).toBe(true)
  })

  it('respects production dependencies, actor channels, and dated shooting records', () => {
    const prerequisite = {
      editing: 'shooting', preview: 'editing', approval: 'preview', telecastHandover: 'approval',
      socialHandover: 'approval', socialUpload: 'socialHandover',
    } as const
    for (const programme of data.programmes) {
      for (const assignment of Object.values(programme.assignments)) {
        expect(data.employees.find(item => item.id === assignment.employeeId)?.channels).toContain(programme.channel)
      }
      for (const stage of stages) {
        if (stage === 'shooting' || !stageComplete(programme, stage)) continue
        expect(stageComplete(programme, prerequisite[stage])).toBe(true)
        expect(programme.production[stage].completedAt).toBeTruthy()
      }
      for (const shooting of programme.shootings) {
        if (shooting.completedAt) expect(shooting.completedAt > shooting.scheduledAt).toBe(true)
      }
    }
  })
})
