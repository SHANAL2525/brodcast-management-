import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, Plus, UserRound } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../../shared/ui/EmptyState'
import { Badge, ChoiceBar } from './ManagementUI'
import { calendarDays, dateTitle, shiftCalendar, shootingLabels, shootingTime, type CalendarEvent, type CalendarView } from './calendar'

const views = [['month', 'Month'], ['week', 'Week'], ['day', 'Day'], ['list', 'List']] as const
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const statusTone = { upcoming: 'blue', completed: 'green', missed: 'amber' } as const

function EventLink({ event, compact, producer }: { event: CalendarEvent; compact?: boolean; producer?: string }) {
  const { programme, shooting, date, status } = event
  const to = `?action=view&programme=${encodeURIComponent(programme.id)}&id=${encodeURIComponent(shooting.id)}&date=${date}`
  return <Link to={to} className={`block min-w-0 rounded-lg border border-neutral-200 border-l-4 p-2 hover:bg-neutral-50 ${programme.channel === 'APLUS TV' ? 'border-l-blue-500' : 'border-l-purple-500'}`}>
    <span className={`block font-semibold ${compact ? 'truncate text-xs' : 'break-words text-sm'}`}>{programme.name}</span>
    <span className="block text-xs text-neutral-700">{shootingTime(shooting.scheduledAt)} · Shoot {shooting.number}</span>
    <span className="block text-xs text-neutral-600">{programme.channel} · {shootingLabels[status]}</span>
    {!compact && <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutral-700">
      <span className="inline-flex items-center gap-1"><MapPin size={13} aria-hidden="true" />{shooting.location || 'Location to be set'}</span>
      <span className="inline-flex items-center gap-1"><UserRound size={13} aria-hidden="true" />{producer || 'Producer unavailable'}</span>
    </span>}
  </Link>
}

export function ShootingCalendar({ view, changeView, selected, selectDate, today, events, producerName }: {
  view: CalendarView; changeView: (view: CalendarView) => void; selected: string; selectDate: (day: string) => void;
  today: string; events: CalendarEvent[]; producerName: (id: string) => string | undefined
}) {
  const agendaRef = useRef<HTMLElement>(null)
  function openDay(day: string) {
    selectDate(day)
    if (window.matchMedia('(max-width: 1023px)').matches) {
      requestAnimationFrame(() => agendaRef.current?.scrollIntoView({ block: 'nearest' }))
    }
  }
  const days = calendarDays(selected, view)
  const index = new Map<string, CalendarEvent[]>()
  for (const event of events) {
    const existing = index.get(event.date)
    if (existing) existing.push(event)
    else index.set(event.date, [event])
  }
  const label = view === 'day' ? dateTitle(selected)
    : view === 'week' ? `${dateTitle(days[0]!, { month: 'short', day: 'numeric' })} – ${dateTitle(days[6]!, { month: 'short', day: 'numeric', year: 'numeric' })}`
    : dateTitle(selected, { month: 'long', year: 'numeric' })
  const booking = (day: string) => `?action=new&date=${day}`
  const agenda = view === 'list' ? days.filter(day => day.slice(0, 7) === selected.slice(0, 7) && index.has(day)) : [selected]

  return <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm" aria-label="Shooting calendar">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <button className="icon-button border-neutral-200" aria-label="Previous period" onClick={() => selectDate(shiftCalendar(selected, view, -1))}><ChevronLeft size={19} /></button>
        <button className="icon-button border-neutral-200" aria-label="Next period" onClick={() => selectDate(shiftCalendar(selected, view, 1))}><ChevronRight size={19} /></button>
        <button className="secondary-button" onClick={() => selectDate(today)}>Today</button>
        <h2 className="text-lg font-bold" aria-live="polite">{label}</h2>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input className="field" type="date" aria-label="Choose date" value={selected} onChange={event => { if (/^\d{4}-\d{2}-\d{2}$/.test(event.target.value)) selectDate(event.target.value) }} />
        <ChoiceBar label="Calendar view" selected={view} choices={views} choose={changeView} />
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 px-4 py-2.5 text-xs">
      <Badge tone="blue">APLUS TV</Badge><Badge tone="purple">CHANNEL ONE</Badge>
      {Object.entries(shootingLabels).map(([key, text]) => <Badge tone={statusTone[key as keyof typeof statusTone]} key={key}>{text}</Badge>)}
      <span className="inline-flex items-center gap-1 text-neutral-600"><Clock size={14} aria-hidden="true" /> Sri Lanka time</span>
    </div>
    <div className={view === 'month' || view === 'week' ? 'grid xl:grid-cols-[minmax(0,1fr)_18rem]' : ''}>
      {(view === 'month' || view === 'week') && <div className="min-w-0 border-b border-neutral-200 xl:border-r xl:border-b-0">
        <div className="grid grid-cols-7 bg-neutral-50">{weekdays.map(day => <div key={day} className="py-2 text-center text-xs font-semibold text-neutral-700">{day}</div>)}</div>
        <div className="grid grid-cols-7">
          {days.map(day => {
            const records = index.get(day) ?? []
            const shown = view === 'week' ? 4 : 2
            const dateClass = `inline-flex size-7 items-center justify-center rounded-md text-xs font-semibold ${day === selected ? 'bg-red-700 text-white' : day === today ? 'bg-red-50 text-red-900' : 'hover:bg-neutral-100'}`
            const accessibleDate = dateTitle(day)
            return <div key={day} className={`min-h-15 min-w-0 space-y-1 border-t border-r border-neutral-200 p-1 lg:min-h-24 ${view === 'month' && day.slice(0, 7) !== selected.slice(0, 7) ? 'bg-neutral-50 text-neutral-500' : ''} ${day === selected ? 'bg-red-50/40' : ''}`}>
              {records.length ? <button className={dateClass} aria-label={`${accessibleDate}, ${records.length} shootings`} aria-pressed={day === selected} onClick={() => openDay(day)}>{Number(day.slice(-2))}</button>
                : <Link className={dateClass} aria-label={`Book shooting for ${accessibleDate}`} to={booking(day)} onClick={() => selectDate(day)}>{Number(day.slice(-2))}</Link>}
              {records.length > 0 && <button type="button" className="mx-auto block rounded bg-blue-50 px-1.5 py-0.5 text-xs font-semibold text-blue-900 lg:hidden"
                aria-label={`Show ${records.length} shootings on ${accessibleDate}`} onClick={() => openDay(day)}>{records.length}</button>}
              <div className="hidden space-y-1 lg:block">
                {records.slice(0, shown).map(event => <EventLink key={event.shooting.id} event={event} compact />)}
                {records.length > shown && <button className="block w-full rounded px-1 py-1 text-left text-xs font-semibold text-red-800 hover:bg-red-50" onClick={() => selectDate(day)}>+{records.length - shown} more</button>}
              </div>
            </div>
          })}
        </div>
      </div>}
      <aside ref={agendaRef} className="min-w-0 space-y-3 bg-neutral-50/60 p-3 sm:p-4" aria-label={view === 'list' ? 'Monthly shooting list' : 'Selected day agenda'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="inline-flex items-center gap-2 font-semibold"><CalendarDays size={17} aria-hidden="true" />{view === 'list' ? 'Shootings this month' : dateTitle(selected)}</h3>
          <Link className="secondary-button inline-flex items-center gap-1" to={booking(selected)}><Plus size={15} aria-hidden="true" /> Book Shooting</Link>
        </div>
        {!agenda.some(day => index.has(day)) ? <EmptyState title="No matching shoots" description="Choose another date, change the filters, or book a shoot." /> :
          agenda.map(day => <section key={day} className="space-y-2">
            {view === 'list' && <h4 className="text-sm font-semibold">{dateTitle(day)}</h4>}
            {(index.get(day) ?? []).map(event => <EventLink key={event.shooting.id} event={event} producer={producerName(event.shooting.producerId)} />)}
          </section>)}
      </aside>
    </div>
  </section>
}
