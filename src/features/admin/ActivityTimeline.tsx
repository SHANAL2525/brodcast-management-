import type { ActivityEntry, Employee } from '../../domain/models'
import { formatBroadcastTime } from '../../shared/time'
import { EmptyState } from '../../shared/ui/EmptyState'

export function ActivityTimeline({ entries, employees }: { entries: ActivityEntry[]; employees: Employee[] }) {
  if (!entries.length) return <EmptyState title="No recorded activity" />
  return <ol className="ml-2 space-y-5 border-l border-neutral-200 pl-5">
    {entries.map(entry => {
      const code = entry.actor.kind === 'employee' ? entry.actor.code ?? employees.find(employee => employee.id === entry.actor.id)?.code : undefined
      const notes = typeof entry.changes.notes === 'string' ? entry.changes.notes : null
      return <li className="relative before:absolute before:top-1.5 before:-left-[25px] before:size-2 before:rounded-full before:bg-red-700" key={entry.id}>
        <p className="font-semibold">{entry.action}</p>
        <p className="text-sm text-neutral-700">{entry.actor.name}{code && ` · ${code}`}</p>
        <time dateTime={entry.at} className="text-xs text-neutral-600">{formatBroadcastTime(entry.at)}</time>
        {notes && <p className="mt-1 text-sm text-neutral-700">{notes}</p>}
      </li>
    })}
  </ol>
}
