import { Bell, Check, TriangleAlert } from 'lucide-react'
import type { Notification } from '../../domain/models'
import { formatBroadcastTime } from '../../shared/time'
import { EmptyState } from '../../shared/ui/EmptyState'
import { SlideOver } from '../../shared/ui/SlideOver'

export function NotificationPanel({ notifications, openProgramme, markRead, onClose, saveError, programmeIds }: {
  notifications: Notification[]; openProgramme: (id: string) => void; markRead: (id: string) => void; onClose: () => void
  saveError: string | null; programmeIds: ReadonlySet<string>
}) {
  const ordered = [...notifications].sort((first, second) => second.createdAt.localeCompare(first.createdAt))
  return <SlideOver title="Notifications" subtitle={`${notifications.filter(item => !item.readAt).length} unread`} onClose={onClose}>
    <div className="min-h-0 flex-1 overflow-auto">
      {saveError && <p role="alert" className="m-4 text-sm text-red-800">{saveError}</p>}
      {!ordered.length && <EmptyState title="No notifications" />}
      <ul className="divide-y divide-neutral-200">
        {ordered.map(item => {
          const Icon = item.type === 'production' ? Bell : TriangleAlert
          return <li className={`flex gap-3 px-5 py-4 ${item.readAt ? '' : 'bg-red-50/50'}`} key={item.id}>
            <Icon aria-hidden="true" size={17} className={`mt-1 shrink-0 ${item.type === 'production' ? 'text-neutral-600' : 'text-amber-700'}`} />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold">{item.title} {!item.readAt && <span className="ml-1 text-xs text-red-800">Unread</span>}</p>
              <p className="mt-0.5 text-neutral-700">{item.message}</p>
              <time dateTime={item.createdAt} className="mt-1 block text-xs text-neutral-600">{formatBroadcastTime(item.createdAt)}</time>
              {programmeIds.has(item.programmeId)
                ? <button className="mt-2 font-semibold text-red-800 underline" onClick={() => openProgramme(item.programmeId)}>Open programme</button>
                : <p className="mt-2 text-neutral-600">Related programme unavailable</p>}
            </div>
            {!item.readAt && <button className="icon-button self-start" title="Mark as read"
              aria-label={`Mark ${item.title} for ${item.message} as read`} onClick={() => markRead(item.id)}><Check size={17} aria-hidden="true" /></button>}
          </li>
        })}
      </ul>
    </div>
  </SlideOver>
}
