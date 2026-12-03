export const broadcastTimezone = 'Asia/Colombo'

const dateTime = new Intl.DateTimeFormat('en-LK', {
  timeZone: broadcastTimezone, dateStyle: 'medium', timeStyle: 'medium',
})
const calendarDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: broadcastTimezone, year: 'numeric', month: '2-digit', day: '2-digit',
})

export function formatBroadcastTime(instant: string): string {
  return dateTime.format(new Date(instant))
}

export function broadcastDate(instant: string): string {
  return calendarDate.format(new Date(instant))
}
