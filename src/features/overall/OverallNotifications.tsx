import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { formatBroadcastTime } from '../../shared/time'
import { EmptyState } from '../../shared/ui/EmptyState'
import { broadcastStore } from '../../state/browserStore'
import { notificationsFor } from '../notifications/recipients'
import { card, OverallHeading } from './OverallUI'

export function OverallNotifications() {
  const { data, error } = useStore(broadcastStore)
  const list = notificationsFor(data?.notifications ?? [], { kind: 'overall' }).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return <>
    <OverallHeading title={`Notifications (${list.filter(item => !item.readAt).length} unread)`} />
    <section className={card}>
      {!list.length && <EmptyState title="No notifications" />}
      <ul className="divide-y divide-neutral-200">{list.map(item => <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 p-4 text-sm">
        <div><p className="font-semibold">{item.title}{item.resolvedAt && <span className="ml-2 text-xs text-neutral-600">Resolved</span>}{!item.readAt && <span className="ml-2 text-xs text-red-800">Unread</span>}</p>
          <p>{item.message}</p><p className="text-xs text-neutral-600">{formatBroadcastTime(item.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {data?.programmes.some(programme => programme.id === item.programmeId) && <Link className="font-semibold text-red-800 underline"
            to={item.type === 'production' ? `/overall/programmes?action=view&id=${item.programmeId}` : `/overall/payments?action=view&programme=${item.programmeId}`}>
              {item.type === 'production' ? 'Open programme' : 'Open payment history'}</Link>}
          {!item.readAt && <button className="secondary-button" onClick={() => {
            try {
              broadcastStore.commit(current => ({ ...current, notifications: current.notifications.map(notification =>
                notification.id === item.id && notification.recipient.kind === 'overall' && !notification.readAt
                  ? { ...notification, readAt: new Date().toISOString() } : notification,
              ) }))
            } catch {
              // The workspace shows the storage failure and retains the unread state.
            }
          }}>Mark as read</button>}
        </div>
      </li>)}</ul>
      {error && <p className="p-4 text-sm text-red-900">{error}</p>}
    </section>
  </>
}
