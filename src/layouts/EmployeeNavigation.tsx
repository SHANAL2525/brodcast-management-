import { Clapperboard, House, MessageSquare, RadioTower, UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

const employeeLinks = [
  { key: 'dashboard', label: 'Home', icon: House },
  { key: 'programmes', label: 'My Programmes', icon: Clapperboard },
  { key: 'notifications', label: 'Messages', icon: MessageSquare },
  { key: 'profile', label: 'My Profile', icon: UserRound },
]

export function EmployeeNavigation({ unread }: { unread: number }) {
  const { search } = useLocation()
  const section = new URLSearchParams(search).get('section') ?? 'dashboard'
  return <aside className="fixed inset-x-0 bottom-0 z-20 border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)] lg:static lg:w-52 lg:shrink-0 lg:border-t-0 lg:border-r lg:pb-0">
    <div className="hidden items-center gap-2 border-b border-neutral-200 p-4 font-bold lg:flex">
      <RadioTower className="shrink-0 text-red-700" size={20} aria-hidden="true" /> Broadcast Management
    </div>
    <nav aria-label="Employee navigation" className="grid grid-cols-4 gap-1 px-1 py-2 lg:grid-cols-1 lg:p-3">
      {employeeLinks.map(({ key, label, icon: Icon }) => <Link key={key} to={`?section=${key}`}
        aria-current={section === key || (key === 'profile' && section === 'activity') || (key === 'programmes' && section === 'tasks') ? 'page' : undefined}
        className="relative flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 text-center text-xs font-semibold hover:bg-neutral-100 focus-visible:outline-offset-[-2px] aria-[current=page]:bg-red-50 aria-[current=page]:text-red-800 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-sm">
        <Icon aria-hidden="true" size={20} className="shrink-0" />
        <span>{label}</span>
        {key === 'notifications' && unread > 0 && <span className="absolute top-0 right-1 rounded-full bg-red-700 px-1 text-[10px] leading-4 text-white lg:static"><span className="sr-only">Unread: </span>{unread}</span>}
      </Link>)}
    </nav>
  </aside>
}
