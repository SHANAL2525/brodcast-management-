import type { BroadcastData } from '../../domain/models'
import { broadcastDate } from '../../shared/time'
import { paymentBalance } from '../payments/balance'
import { addDays } from './calendar'

export type PaymentCategory = 'collect' | 'overdue' | 'paid' | 'nonPaid' | 'all'
export type CollectionFilter = '' | 'unpaid' | 'partial' | 'soon'

export function paymentRows(data: BroadcastData, now: string) {
  return data.programmes.map(programme => ({ programme, balance: paymentBalance(programme, data.payments, now) }))
}
export type PaymentRow = ReturnType<typeof paymentRows>[number]

export function collectionTotals(rows: readonly PaymentRow[]) {
  const totals = { expected: 0, received: 0, remaining: 0, overdue: 0, overdueCount: 0 }
  for (const { programme, balance } of rows) {
    if (programme.payment.type !== 'paid') continue
    totals.expected += programme.payment.agreedMinor
    totals.received += balance.receivedMinor
    totals.remaining += balance.outstandingMinor
    if (balance.status === 'overdue') {
      totals.overdue += balance.outstandingMinor
      totals.overdueCount++
    }
  }
  return totals
}

export function collectionPercent(receivedMinor: number, expectedMinor: number) {
  return expectedMinor > 0 ? Math.min(100, Math.max(0, receivedMinor / expectedMinor * 100)) : 0
}

export function inPaymentCategory(row: PaymentRow, category: PaymentCategory) {
  if (category === 'all') return true
  if (category === 'collect') return row.balance.outstandingMinor > 0
  return row.balance.status === category
}

export function selectPaymentRows(rows: readonly PaymentRow[], category: PaymentCategory, filter: CollectionFilter, now: string) {
  const today = broadcastDate(now)
  const nextWeek = addDays(today, 7)
  const priority = (row: PaymentRow) => row.balance.status === 'overdue' ? 0 : row.balance.outstandingMinor > 0 ? 1 : 2
  const dueDate = ({ programme }: PaymentRow) => programme.payment.type === 'paid' ? programme.payment.dueDate : ''
  return rows.filter(row => {
    if (!inPaymentCategory(row, category)) return false
    if (category !== 'collect' || !filter) return true
    if (filter === 'unpaid') return row.balance.receivedMinor === 0
    if (filter === 'partial') return row.balance.receivedMinor > 0
    const due = dueDate(row)
    return due >= today && due <= nextWeek
  }).sort((a, b) => priority(a) - priority(b) || dueDate(a).localeCompare(dueDate(b)))
}

export function remainingAmountInput(outstandingMinor: number) {
  return `${Math.trunc(outstandingMinor / 100)}.${String(outstandingMinor % 100).padStart(2, '0')}`
}
