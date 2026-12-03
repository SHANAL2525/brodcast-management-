import { broadcastTimezone } from '../../shared/time'

export { formatPaymentAmount as lkr } from '../payments/balance'
const inputFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: broadcastTimezone, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export const localInput = (iso: string) => inputFormat.format(new Date(iso)).replace(' ', 'T')

export function colomboInstant(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw new Error('Enter a date and time in Sri Lanka time.')
  const date = new Date(value + ':00+05:30')
  if (!Number.isFinite(date.getTime()) || localInput(date.toISOString()) !== value) throw new Error('Enter a valid date and time.')
  return date.toISOString()
}

export function minorUnits(value: string) {
  const [whole, fraction = ''] = value.trim().split('.')
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) throw new Error('Enter a valid LKR amount with up to two decimal places.')
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  if (!Number.isSafeInteger(amount)) throw new Error('The LKR amount is too large.')
  return amount
}
