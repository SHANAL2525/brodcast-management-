import type { BroadcastData } from '../../domain/models'
import { broadcastDate } from '../../shared/time'
import { paymentBalance } from '../payments/balance'

export function refreshPaymentAlerts(data: Readonly<BroadcastData>, at: string): BroadcastData {
  const balances = new Map(data.programmes.map(programme => [programme.id, paymentBalance(programme, data.payments, at)]))
  const programmes = new Map(data.programmes.map(programme => [programme.id, programme]))
  let changed = false
  const notifications = data.notifications.map(item => {
    if (item.type !== 'outstandingPayment' && item.type !== 'overduePayment') return item
    const balance = balances.get(item.programmeId)
    const programme = programmes.get(item.programmeId)
    const dueDate = programme?.payment.type === 'paid' ? programme.payment.dueDate : undefined
    const matchesDeadline = !item.dedupeKey || (dueDate && item.dedupeKey.endsWith(`:${dueDate}`))
    const relevant = balance && balance.outstandingMinor > 0 && matchesDeadline
      && (balance.status === 'overdue') === (item.type === 'overduePayment')
    if (relevant) {
      if (!item.resolvedAt) return item
      changed = true
      return { ...item, resolvedAt: undefined, readAt: undefined }
    }
    if (item.resolvedAt) return item
    changed = true
    return { ...item, resolvedAt: at, readAt: item.readAt ?? at }
  })
  for (const programme of data.programmes) {
    if (programme.payment.type !== 'paid') continue
    const dueDate = programme.payment.dueDate
    const { status, outstandingMinor } = balances.get(programme.id)!
    if (outstandingMinor <= 0) continue
    const overdue = status === 'overdue'
    const type = overdue ? 'overduePayment' : 'outstandingPayment'
    for (const kind of ['admin', 'overall'] as const) {
      const dedupeKey = `${kind}:${programme.id}:${type}:${dueDate}`
      const duplicate = notifications.some(item => !item.resolvedAt && (item.dedupeKey === dedupeKey || (
        !item.dedupeKey && item.recipient.kind === kind && item.programmeId === programme.id && item.type === type
        && (overdue === (broadcastDate(item.createdAt) > dueDate))
      )))
      if (duplicate) continue
      notifications.push({
        id: crypto.randomUUID(), recipient: { kind }, programmeId: programme.id, type, dedupeKey,
        title: overdue ? 'Payment overdue' : 'Payment outstanding', message: programme.name, createdAt: at,
      })
    }
  }
  return !changed && notifications.length === data.notifications.length ? data : { ...data, notifications }
}
