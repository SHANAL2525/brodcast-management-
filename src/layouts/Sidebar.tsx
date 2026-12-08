import { Bell, CalendarDays, Clapperboard, CreditCard, LayoutDashboard, RadioTower, Users } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'

export type WorkspaceRole = 'Admin' | 'Overall' | 'Employee'

const links = {
  Admin: [{ to: '/admin', label: 'Track programmes', icon: LayoutDashboard }],
  Overall: [
    { to: '/overall', label: 'Home', icon: LayoutDashboard },
    { to: '/overall/programmes', label: 'Programmes', icon: Clapperboard },
    { to: '/overall/employees', label: 'Employees', icon: Users },
    { to: '/overall/shooting', label: 'Shooting Calendar', icon: CalendarDays },
    { to: '/overall/payments', label: 'Payments', icon: CreditCard },
    { to: '/overall/notifications', label: 'Messages', icon: Bell },
  ],
  Employee: [{ to: '/employee', label: 'Choose a profile', icon: Users }],
}

export function Sidebar({ role, collapsed, mobileOpen, closeMobile, overallUnread = 0 }: {
  role: WorkspaceRole; collapsed: boolean; mobileOpen: boolean; closeMobile: () => void; overallUnread?: number
}) {
  return <aside id="workspace-sidebar" className={`min-w-0 shrink-0 border-r border-neutral-200 bg-white
    ${mobileOpen ? 'block' : 'hidden'} lg:block ${collapsed ? 'lg:w-16' : 'lg:w-52'}`}>
    <Link to="/" aria-label="Broadcast Management home" className="flex min-h-16 items-center gap-2.5 border-b border-neutral-200 px-4">
      <span className="grid size-8 shrink-0 place-items-center rounded bg-red-700 text-white"><RadioTower size={18} aria-hidden="true" /></span>
      <span className={`min-w-0 leading-tight ${collapsed ? 'lg:sr-only' : ''}`}>
        <span className="block text-sm font-bold">Broadcast Management</span>
        <span className="text-[10px] font-medium text-neutral-600">APLUS TV · CHANNEL ONE</span>
      </span>
    </Link>
    <nav aria-label={`${role} navigation`} className="space-y-1 p-2.5">
      {links[role].map(({ to, label, icon: Icon }) => <NavLink key={to} end to={to} title={collapsed ? label : undefined}
        onClick={closeMobile}
        className={({ isActive }) => `flex min-h-10 items-center gap-2.5 rounded px-3 text-sm font-semibold
          ${isActive ? 'bg-red-50 text-red-800' : 'text-neutral-700 hover:bg-neutral-100'}`}>
        <Icon size={17} aria-hidden="true" className="shrink-0" />
        <span className={collapsed ? 'lg:sr-only' : ''}>{label}</span>
        {to === '/overall/notifications' && overallUnread > 0 && <span className={collapsed ? 'sr-only' : 'ml-auto rounded-full bg-red-100 px-1.5 text-xs text-red-900'}><span className="sr-only">Unread: </span>{overallUnread}</span>}
      </NavLink>)}
    </nav>
  </aside>
}
