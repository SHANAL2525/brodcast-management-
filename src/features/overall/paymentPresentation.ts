import type { paymentBalance } from '../payments/balance'

export type PaymentStatus = ReturnType<typeof paymentBalance>['status']

export const paymentStatuses = {
  nonPaid: { label: 'Non-paid', tone: 'neutral' },
  unpaid: { label: 'Unpaid', tone: 'amber' },
  partial: { label: 'Partially paid', tone: 'amber' },
  overdue: { label: 'Overdue', tone: 'red' },
  paid: { label: 'Fully paid', tone: 'green' },
} as const

export const paymentChoices = [['', 'All'], ['unpaid', 'Unpaid'], ['partial', 'Partially Paid'],
  ['overdue', 'Overdue'], ['paid', 'Fully Paid'], ['nonPaid', 'Non-paid']] as const
