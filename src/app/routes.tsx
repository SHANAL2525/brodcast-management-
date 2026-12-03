import { createBrowserRouter } from 'react-router-dom'
import { EmployeeDashboard } from '../features/employees/EmployeeDashboard'
import { EmployeeEntry } from '../features/employees/EmployeeEntry'
import { EmployeesPage } from '../features/overall/EmployeesPage'
import { OverallDashboard } from '../features/overall/OverallDashboard'
import { OverallNotifications } from '../features/overall/OverallNotifications'
import { PaymentsPage } from '../features/overall/PaymentsPage'
import { ProgrammesPage } from '../features/overall/ProgrammesPage'
import { ShootingPage } from '../features/overall/ShootingPage'
import { AppLayout } from '../layouts/AppLayout'
import { AdminDashboard } from '../pages/AdminDashboard'
import { RoleSelection } from '../pages/RoleSelection'
import { WorkspaceEntry } from '../pages/WorkspaceEntry'

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <RoleSelection /> },
      { path: 'admin', element: <AdminDashboard /> },
      {
        path: 'overall', children: [
          { index: true, element: <OverallDashboard /> },
          { path: 'programmes', element: <ProgrammesPage /> },
          { path: 'employees', element: <EmployeesPage /> },
          { path: 'shooting', element: <ShootingPage /> },
          { path: 'payments', element: <PaymentsPage /> },
          { path: 'notifications', element: <OverallNotifications /> },
        ],
      },
      { path: 'employee', element: <EmployeeEntry /> },
      { path: 'employee/:employeeCode', element: <EmployeeDashboard /> },
      { path: '*', element: <WorkspaceEntry title="Page not found" /> },
    ],
  },
])
