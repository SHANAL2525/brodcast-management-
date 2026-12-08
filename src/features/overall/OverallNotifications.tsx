import { Bell, CalendarDays, CheckCheck, Clapperboard, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useChannelData } from '../../state/channelData'
import { broadcastDate, formatBroadcastTime } from '../../shared/time'
import { EmptyState } from '../../shared/ui/EmptyState'
import { useCurrentInstant } from '../../shared/useCurrentInstant'
import { broadcastStore } from '../../state/browserStore'
import { notificationsFor } from '../notifications/recipients'
import { ActionLink, Badge, ChoiceBar } from './ManagementUI'
import { OverallHeading } from './OverallUI'
import { markOverallRead, messageCategory, messageGroup } from './inbox'

const filters = [['all', 'All messages'], ['unread', 'Unread'], ['payment', 'Payment alerts'], ['shooting', 'Shooting'], ['production', 'Production updates']] as const
const icons = { payment: Wallet, shooting: CalendarDays, production: Clapperboard, other: Bell }
const descriptions: Record<string, string> = {
  'Payment overdue': 'The due date has passed. Check the remaining balance.',
  'Payment outstanding': 'There is still money to collect for this programme.',
  'Shooting completed': 'The producer marked all planned shoots as done.',
  'Programme production completed': 'All production steps are complete.',
  'Social media upload completed': 'The social media team recorded the upload.',
}

export function OverallNotifications() {
  const data = useChannelData()
  const [filter, setFilter] = useState<(typeof filters)[number][0]>('all')
  const today = broadcastDate(useCurrentInstant())
  const list = notificationsFor(data?.notifications ?? [], { kind: 'overall' }).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const unread = list.filter(item => !item.readAt).length
  const visible = list.filter(item => filter === 'all' || (filter === 'unread' ? !item.readAt : messageCategory(item) === filter))
  const visibleUnread = visible.filter(item => !item.readAt).length
  function markRead(id?: string) {
    try {
      broadcastStore.commit(current => markOverallRead(current, new Date().toISOString(), id, new Set(visible.map(item => item.id))))
    } catch {
      // The workspace displays storage errors.
    }
  }
  return <div className="mx-auto max-w-4xl space-y-4">
    <OverallHeading title="Messages" description={unread ? `${unread} unread message${unread === 1 ? '' : 's'}` : 'You are all caught up.'}
      action={visibleUnread > 0 && <button type="button" className="secondary-button inline-flex items-center gap-2" onClick={() => markRead()}><CheckCheck size={17} aria-hidden="true" /> Mark All as Read</button>} />
    <ChoiceBar label="Message filter" choices={filters} selected={filter} choose={setFilter} />
    {!visible.length && <EmptyState title="No messages in this view" description="Choose another filter to see more messages." />}
    {(['Today', 'Yesterday', 'Earlier'] as const).map(group => {
      const items = visible.filter(item => messageGroup(item, today) === group)
      if (!items.length) return null
      return <section key={group} className="space-y-2" aria-label={group}>
        <h2 className="px-1 text-sm font-bold text-neutral-700">{group}</h2>
        <ul className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm divide-y divide-neutral-200">{items.map(item => {
          const category = messageCategory(item)
          const Icon = icons[category]
          const programme = data?.programmes.find(prog => prog.id === item.programmeId)
          const event = category === 'shooting' && programme?.shootings.filter(shooting => shooting.completedAt)
            .sort((a, b) => (b.recordedAt ?? b.completedAt ?? '').localeCompare(a.recordedAt ?? a.completedAt ?? ''))[0]
          const link = event ? `/overall/shooting?action=view&programme=${item.programmeId}&id=${event.id}&date=${broadcastDate(event.scheduledAt)}`
            : category === 'payment' ? `/overall/payments?action=view&programme=${item.programmeId}`
            : `/overall/programmes?action=view&id=${item.programmeId}`
          return <li key={item.id} className={`flex gap-3 p-4 ${!item.readAt ? 'bg-red-50/40' : ''}`}>
            <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${category === 'payment' ? 'bg-amber-50 text-amber-800' : category === 'shooting' ? 'bg-blue-50 text-blue-800' : 'bg-neutral-100 text-neutral-700'}`}><Icon size={20} aria-hidden="true" /></span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2"><h3 className="font-bold">{item.title}</h3>
                <Badge tone={item.resolvedAt ? 'green' : item.readAt ? 'neutral' : 'red'}>{item.resolvedAt ? 'Resolved' : item.readAt ? 'Read' : 'Unread'}</Badge></div>
              {programme && <p className="break-words text-sm font-semibold">{programme.name}</p>}
              <p className="break-words text-sm text-neutral-700">{descriptions[item.title] ?? item.message}</p>
              <time dateTime={item.createdAt} className="block text-sm text-neutral-600">{formatBroadcastTime(item.createdAt)}</time>
              <div className="flex flex-wrap gap-2 pt-1">
                {programme && <ActionLink to={link}>{category === 'payment' ? 'Open Payment History' : event ? 'Open Shooting' : 'Open Programme'}</ActionLink>}
                {!item.readAt && <button type="button" className="secondary-button" onClick={() => markRead(item.id)}>Mark as read</button>}
              </div>
            </div>
          </li>
        })}</ul>
      </section>
    })}
  </div>
}
