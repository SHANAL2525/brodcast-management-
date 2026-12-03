import type { BroadcastData, Channel, Programme, Stage } from '../../domain/models'
import { paymentBalance } from '../payments/balance'
import { productionComplete, shootingProgress } from '../production/progress'

export interface Filters {
  search: string
  channel: Channel | ''
  type: Programme['type'] | ''
  status: 'active' | 'complete' | ''
}

export const emptyFilters: Filters = { search: '', channel: '', type: '', status: '' }

export function stageComplete(programme: Programme, stage: Stage) {
  return stage === 'shooting' ? shootingProgress(programme).done : programme.production[stage].status === 'completed'
}

export function filterProgrammes(programmes: Programme[], filters: Filters) {
  const query = filters.search.trim().toLowerCase()
  return programmes.filter(programme =>
    (!query || [programme.name, programme.id].some(value => value.toLowerCase().includes(query))) &&
    (!filters.channel || programme.channel === filters.channel) &&
    (!filters.type || programme.type === filters.type) &&
    (!filters.status || productionComplete(programme) === (filters.status === 'complete')),
  )
}

export function paymentWarning(programme: Programme, payments: BroadcastData['payments'], now: string) {
  const balance = paymentBalance(programme, payments, now)
  if (balance.outstandingMinor <= 0) return null
  return balance.status === 'overdue' ? 'Payment overdue' : 'Payment outstanding'
}

export function dashboardStatistics(data: BroadcastData, now: string) {
  const completed = data.programmes.filter(productionComplete).length
  return {
    total: data.programmes.length, active: data.programmes.length - completed, completed,
    alerts: data.programmes.filter(programme => paymentWarning(programme, data.payments, now)).length,
  }
}

export function markAdminNotificationRead(data: Readonly<BroadcastData>, id: string, at: string): BroadcastData {
  if (!data.notifications.some(item => item.id === id && item.recipient.kind === 'admin' && !item.readAt)) return data
  return { ...data, notifications: data.notifications.map(item =>
    item.id === id && item.recipient.kind === 'admin' ? { ...item, readAt: at } : item,
  ) }
}
