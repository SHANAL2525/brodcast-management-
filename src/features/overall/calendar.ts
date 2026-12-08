import type { Programme, Shooting } from '../../domain/models'
import { broadcastDate, broadcastTimezone } from '../../shared/time'

export type CalendarView = 'month' | 'week' | 'day' | 'list'
export type ShootingStatus = 'upcoming' | 'completed' | 'missed'
export interface CalendarEvent { programme: Programme; shooting: Shooting; date: string; status: ShootingStatus }

const civilDate = (day: string) => new Date(day + 'T00:00:00Z')
const dayKey = (date: Date) => date.toISOString().slice(0, 10)

export function addDays(day: string, offset: number) {
  const date = civilDate(day)
  date.setUTCDate(date.getUTCDate() + offset)
  return dayKey(date)
}

export function startOfWeek(day: string) {
  return addDays(day, -((civilDate(day).getUTCDay() + 6) % 7))
}

export function calendarDays(day: string, view: CalendarView) {
  if (view === 'day') return [day]
  const monthStart = day.slice(0, 7) + '-01'
  const first = startOfWeek(view === 'week' ? day : monthStart)
  if (view === 'week') return Array.from({ length: 7 }, (_, index) => addDays(first, index))
  const nextMonth = shiftCalendar(monthStart, 'month', 1)
  const last = addDays(startOfWeek(addDays(nextMonth, -1)), 6)
  const length = (civilDate(last).getTime() - civilDate(first).getTime()) / 86_400_000 + 1
  return Array.from({ length }, (_, index) => addDays(first, index))
}

export function shiftCalendar(day: string, view: CalendarView, direction: number) {
  if (view === 'day' || view === 'week') return addDays(day, direction * (view === 'day' ? 1 : 7))
  const date = civilDate(day)
  const original = date.getUTCDate()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + direction)
  const last = new Date(date)
  last.setUTCMonth(last.getUTCMonth() + 1, 0)
  date.setUTCDate(Math.min(original, last.getUTCDate()))
  return dayKey(date)
}

export function scheduleEvents(programmes: Programme[], now: string): CalendarEvent[] {
  return programmes.flatMap(programme => programme.shootings.map(shooting => ({
    programme, shooting, date: broadcastDate(shooting.scheduledAt),
    status: shooting.completedAt ? 'completed' as const : shooting.scheduledAt < now ? 'missed' as const : 'upcoming' as const,
  }))).sort((a, b) => a.shooting.scheduledAt.localeCompare(b.shooting.scheduledAt))
}

export const shootingLabels: Record<ShootingStatus, string> = { upcoming: 'Upcoming', completed: 'Completed', missed: 'Missed' }
const localClock = new Intl.DateTimeFormat('en-LK', { timeZone: broadcastTimezone, hour: 'numeric', minute: '2-digit', hour12: true })
export const shootingTime = (instant: string) => localClock.format(new Date(instant))
export function dateTitle(day: string, options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' }) {
  return new Intl.DateTimeFormat('en-LK', { ...options, timeZone: 'UTC' }).format(civilDate(day))
}
