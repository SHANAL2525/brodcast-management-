import type { BroadcastData, Notification } from '../../domain/models'
import { broadcastDate } from '../../shared/time'
import { addDays } from './calendar'

export function messageCategory(item: Notification) {
  if (item.type === 'overduePayment' || item.type === 'outstandingPayment') return 'payment'
  if (item.type === 'production' && item.title === 'Shooting completed') return 'shooting'
  if (item.type === 'production') return 'production'
  return 'other'
}

export function messageGroup(item: Notification, today: string) {
  const sent = broadcastDate(item.createdAt)
  return sent === today ? 'Today' : sent === addDays(today, -1) ? 'Yesterday' : 'Earlier'
}

export function markOverallRead(data: Readonly<BroadcastData>, at: string, id?: string, visibleIds?: ReadonlySet<string>): BroadcastData {
  if (!data.notifications.some(item => item.recipient.kind === 'overall' && !item.readAt && (!id || item.id === id) && (!visibleIds || visibleIds.has(item.id)))) return data
  return { ...data, notifications: data.notifications.map(item =>
    item.recipient.kind === 'overall' && !item.readAt && (!id || item.id === id) && (!visibleIds || visibleIds.has(item.id)) ? { ...item, readAt: at } : item) }
}
