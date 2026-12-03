import { ArrowLeft, Bell, Menu, PanelLeft, RadioTower } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { WorkspaceRole } from './Sidebar'

export function Topbar({ role, locationLabel, collapsed, mobileOpen, toggleSidebar, toggleMobile, unread, showNotifications }: {
  role: WorkspaceRole; locationLabel: string; collapsed: boolean; mobileOpen: boolean
  toggleSidebar: () => void; toggleMobile: () => void; unread: number; showNotifications?: () => void
}) {
  return <header className="flex min-h-16 items-center justify-between gap-2 border-b border-neutral-200 bg-white px-3 sm:px-5">
    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
      <button className="icon-button hidden lg:inline-flex" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-controls="workspace-sidebar" aria-expanded={!collapsed} onClick={toggleSidebar}><PanelLeft size={18} aria-hidden="true" /></button>
      <button className="icon-button lg:hidden" aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
        aria-controls="workspace-sidebar" aria-expanded={mobileOpen} onClick={toggleMobile}><Menu size={18} aria-hidden="true" /></button>
      <RadioTower className="shrink-0 text-red-700 lg:hidden" size={18} aria-hidden="true" />
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-xs sm:text-sm">
        <Link to="/" className="hidden whitespace-nowrap text-neutral-600 hover:text-red-800 sm:inline">Workspaces</Link>
        <span aria-hidden="true" className="hidden text-neutral-400 sm:block">/</span>
        <span className="truncate font-semibold" aria-current="page">{locationLabel}</span>
      </nav>
    </div>
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
      <span className="rounded border border-neutral-200 bg-neutral-50 px-2 py-1 text-xs font-semibold text-neutral-700">{role}</span>
      {showNotifications && <button className="icon-button relative" aria-haspopup={role === 'Admin' ? 'dialog' : undefined} title="Notifications"
        aria-label={`Notifications (${unread} unread)`} onClick={showNotifications}>
        <Bell size={18} aria-hidden="true" />
        {unread > 0 && <span aria-hidden="true" className="absolute -top-1 -right-1 min-w-4 rounded-full bg-red-700 px-1 text-[10px] leading-4 font-bold text-white">{unread}</span>}
      </button>}
      <Link to="/" className="icon-button gap-2 sm:w-auto sm:px-2" aria-label="Return to role selection" title="Return to role selection">
        <ArrowLeft size={16} aria-hidden="true" /><span className="hidden text-xs font-semibold sm:inline">Switch role</span>
      </Link>
    </div>
  </header>
}
