import { LayoutDashboard, RadioTower, Settings2, Users } from 'lucide-react'
import { Link } from 'react-router-dom'

const roles = [
  { label: 'Admin', path: '/admin', icon: LayoutDashboard, description: 'See which programmes are done, what is still in progress, and which payments need attention.' },
  { label: 'Overall', path: '/overall', icon: Settings2, description: 'Add programmes, assign staff, plan shoots, and record payments.' },
  { label: 'Employee', path: '/employee', icon: Users, description: 'Pick your profile and see what work you can do next.' },
]

export function RoleSelection() {
  return (
    <div className="grid min-h-screen place-items-center px-4 py-12">
      <section className="w-full max-w-3xl space-y-6 rounded-lg border border-neutral-200 bg-white p-5 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded bg-red-700 text-white"><RadioTower size={24} aria-hidden="true" /></span>
          <div><p className="font-semibold">Broadcast Management</p><p className="text-xs text-neutral-600">APLUS TV · CHANNEL ONE</p></div>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Choose a workspace</h1>
        <nav aria-label="Development role" className="grid gap-3 sm:grid-cols-3">
          {roles.map(({ label, path, description, icon: Icon }) => (
            <Link key={path} to={path} className="flex min-w-0 flex-col gap-2 rounded-md border border-neutral-200 p-4 hover:border-red-700 hover:bg-red-50">
              <Icon size={19} aria-hidden="true" className="text-red-700" />
              <span className="font-semibold">{label}</span>
              <span className="text-sm text-neutral-600">{description}</span>
            </Link>
          ))}
        </nav>
        <p className="text-xs text-neutral-600">This is a demo. You can open any workspace without signing in.</p>
      </section>
    </div>
  )
}
