import type { PaymentTransaction, Programme } from '../../domain/models'
import { broadcastDate } from '../../shared/time'

const currency = new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', currencyDisplay: 'code' })

export function formatPaymentAmount(minor: number) {
  const fraction = String(Math.abs(minor % 100)).padStart(2, '0')
  return currency.formatToParts(Math.trunc(minor / 100))
    .map(part => part.type === 'fraction' ? fraction : part.value).join('')
}

export function paymentBalance(programme: Programme, payments: PaymentTransaction[], now: string) {
  if (programme.payment.type === 'nonPaid') {
    return { receivedMinor: 0, outstandingMinor: 0, status: 'nonPaid' } as const
  }

  const receivedMinor = payments.filter(payment => payment.programmeId === programme.id)
    .reduce((total, payment) => total + payment.amountMinor, 0)
  const outstandingMinor = programme.payment.agreedMinor - receivedMinor
  const status = outstandingMinor === 0 ? 'paid'
    : broadcastDate(now) > programme.payment.dueDate ? 'overdue'
    : receivedMinor > 0 ? 'partial' : 'unpaid'
  return { receivedMinor, outstandingMinor, status } as const
}

export function validatePaymentAmount(amountMinor: number, outstandingMinor: number): void {
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    throw new Error('Enter a positive payment amount in LKR with up to two decimal places.')
  }
  if (amountMinor > outstandingMinor) {
    throw new Error('The payment exceeds the outstanding balance.')
  }
}
