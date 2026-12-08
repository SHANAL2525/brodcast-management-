import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useStore } from 'zustand'
import { NotificationPanel } from '../features/admin/NotificationPanel'
import { ProgrammeDetailDrawer } from '../features/admin/ProgrammeDetailDrawer'
import { markAdminNotificationRead } from '../features/admin/monitoring'
import { employeeForCode } from '../features/production/workflow'
import { refreshPaymentAlerts } from '../features/overall/paymentAlerts'
import { notificationsFor } from '../features/notifications/recipients'
import { useCurrentInstant } from '../shared/useCurrentInstant'
import { useChannelData } from '../state/channelData'
import { storageKey } from '../storage/broadcastStorage'
import { broadcastStore } from '../state/browserStore'
import { EmployeeNavigation } from './EmployeeNavigation'
import { Sidebar, type WorkspaceRole } from './Sidebar'
import { GlobalChannelSwitcher } from './GlobalChannelSwitcher'
import { Topbar } from './Topbar'

export interface AdminWorkspaceContext {
  openProgramme: (id: string) => void
  now: string
}

type Panel = { kind: 'notifications' } | { kind: 'programme'; id: string }

const locations: Record<string, string> = {
  '/admin': 'Production monitor', '/overall': 'Home', '/overall/programmes': 'Programmes',
  '/overall/employees': 'Employees', '/overall/shooting': 'Shooting Calendar', '/overall/payments': 'Payments', '/overall/notifications': 'Messages', '/employee': 'Employee profiles',
}

function checkStorage(event: StorageEvent) {
  if (event.key === storageKey || event.key === null) broadcastStore.checkForExternalChanges()
}

export function AppLayout() {
  const { pathname } = useLocation()
  const role: WorkspaceRole = pathname.startsWith('/admin') ? 'Admin' : pathname.startsWith('/overall') ? 'Overall' : 'Employee'
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [panel, setPanel] = useState<Panel | null>(null)
  const trigger = useRef<HTMLElement | null>(null)
  const { data: workspace, error } = useStore(broadcastStore)
  const data = useChannelData()
  const conflict = useStore(broadcastStore, state => state.status === 'ready' && state.conflict === true)
  useEffect(() => {
    window.addEventListener('storage', checkStorage)
    window.addEventListener('focus', broadcastStore.checkForExternalChanges)
    return () => {
      window.removeEventListener('storage', checkStorage)
      window.removeEventListener('focus', broadcastStore.checkForExternalChanges)
    }
  }, [])
  const now = useCurrentInstant()
  useEffect(() => {
    if (role === 'Employee' || !workspace || conflict) return
    try {
      broadcastStore.commit(current => refreshPaymentAlerts(current, new Date().toISOString()))
    } catch {
      // The shared layout displays storage errors.
    }
  }, [role, workspace, now, conflict])
  const notifications = role === 'Admin' && data ? notificationsFor(data.notifications, { kind: 'admin' }).filter(item => !item.resolvedAt) : []
  const code = /^\/employee\/([^/]+)\/?$/.exec(pathname)?.[1]
  const selectedEmployee = code && workspace ? employeeForCode(workspace.employees, code) : undefined
  const unread = selectedEmployee && data
    ? notificationsFor(data.notifications, { kind: 'employee', employeeId: selectedEmployee.id }).filter(item => !item.readAt).length
    : notifications.filter(notification => !notification.readAt).length
  const overallUnread = role === 'Overall' && data ? notificationsFor(data.notifications, { kind: 'overall' }).filter(item => !item.readAt).length : 0
  const programme = panel?.kind === 'programme' ? data?.programmes.find(item => item.id === panel.id) : undefined
  const locationLabel = locations[pathname.replace(/\/$/, '')] ?? (role === 'Employee' ? 'Employee dashboard' : 'Workspace')

  function showPanel(next: Panel) {
    if (!panel && document.activeElement instanceof HTMLElement) trigger.current = document.activeElement
    setPanel(next)
  }

  function closePanel() {
    setPanel(null)
    trigger.current?.focus()
  }

  function markRead(id: string) {
    try {
      broadcastStore.commit(current => markAdminNotificationRead(current, id, new Date().toISOString()))
    } catch {
      // The store preserves the unread flag and exposes the failure to the layout.
    }
  }

  const showError = error && <p role="alert" className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-900">{error}{conflict && <button type="button" className="ml-2 font-semibold underline" onClick={() => window.location.reload()}>Reload workspace</button>}</p>

  if (pathname === '/' || !/^\/(admin|overall|employee)(?:\/|$)/.test(pathname)) {
    return <main className="min-h-screen"><GlobalChannelSwitcher />{showError}<Outlet /></main>
  }

  return (
    <div className="min-h-screen lg:flex">
      {selectedEmployee ? <EmployeeNavigation unread={unread} /> : <Sidebar role={role} overallUnread={overallUnread} collapsed={collapsed} mobileOpen={mobileOpen} closeMobile={() => setMobileOpen(false)} />}
      <div className="min-w-0 flex-1">
        {!selectedEmployee && <Topbar role={role} locationLabel={locationLabel} collapsed={collapsed} mobileOpen={mobileOpen}
          toggleSidebar={() => setCollapsed(value => !value)} toggleMobile={() => setMobileOpen(value => !value)}
          unread={unread} showNotifications={role === 'Admin' ? () => showPanel({ kind: 'notifications' }) : undefined} />}
        <GlobalChannelSwitcher />
        <main className={selectedEmployee ? 'p-4 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:p-6 sm:pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-6' : 'p-3 sm:p-5 xl:p-6'}>
          {showError}
          <Outlet context={{ now, openProgramme: (id: string) => showPanel({ kind: 'programme', id }) } satisfies AdminWorkspaceContext} />
        </main>
      </div>
      {role === 'Admin' && panel?.kind === 'notifications' &&
        <NotificationPanel notifications={notifications} markRead={markRead} onClose={closePanel}
          saveError={error} openProgramme={id => { if (data?.programmes.some(item => item.id === id)) showPanel({ kind: 'programme', id }) }}
          programmeIds={new Set(data?.programmes.map(item => item.id))} />}
      {role === 'Admin' && programme && data &&
        <ProgrammeDetailDrawer key={programme.id} programme={programme} data={data} now={now} onClose={closePanel} />}
    </div>
  )
}
