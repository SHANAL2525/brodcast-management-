import { Activity, CheckSquare, Clapperboard, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useStore } from 'zustand'
import { ProgrammeFilters } from '../features/admin/ProgrammeFilters'
import { ProgrammeMatrix } from '../features/admin/ProgrammeMatrix'
import { dashboardStatistics, emptyFilters, filterProgrammes } from '../features/admin/monitoring'
import type { AdminWorkspaceContext } from '../layouts/AppLayout'
import { EmptyState } from '../shared/ui/EmptyState'
import { broadcastStore } from '../state/browserStore'

export function AdminDashboard() {
  const { now, openProgramme } = useOutletContext<AdminWorkspaceContext>()
  const data = useStore(broadcastStore, state => state.data)
  const [filters, setFilters] = useState(emptyFilters)
  if (!data) return <EmptyState title="Production data unavailable" />

  const statistics = dashboardStatistics(data, now)
  const list = filterProgrammes(data.programmes, filters)
  const cards = [
    { label: 'Total programmes', value: statistics.total, icon: Clapperboard },
    { label: 'In progress', value: statistics.active, icon: Activity },
    { label: 'Finished programmes', value: statistics.completed, icon: CheckSquare },
    { label: 'Programmes with money due', value: statistics.alerts, icon: TriangleAlert },
  ]
  return <div className="space-y-4">
    <div>
      <h1 className="text-[26px] font-semibold tracking-tight">Production monitor</h1>
      <p className="mt-1 text-sm text-neutral-600">APLUS TV and CHANNEL ONE</p>
    </div>
    <dl className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
      {cards.map(({ label, value, icon: Icon }) => <div key={label} className="flex items-start justify-between gap-1 rounded-md border border-neutral-200 bg-white px-3 py-3 sm:px-4">
        <div><dt className="text-xs font-semibold text-neutral-600 sm:text-sm">{label}</dt>
          <dd className="mt-1 text-2xl leading-tight font-semibold tabular-nums">{value}</dd></div>
        <Icon size={17} aria-hidden="true" className={`mt-0.5 shrink-0 ${label === 'Programmes with money due' ? 'text-amber-700' : 'text-neutral-500'}`} />
      </div>)}
    </dl>
    <section aria-labelledby="matrix-heading" className="min-w-0 rounded-md border border-neutral-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4">
        <h2 id="matrix-heading" className="text-base font-semibold">Programme progress</h2>
        <p role="status" className="text-xs text-neutral-600 tabular-nums">Showing {list.length} of {statistics.total} programmes</p>
      </div>
      <p className="px-4 pt-2 text-sm text-neutral-700">Red with a check means done. White means that step is still open.</p>
      <ProgrammeFilters filters={filters} setFilters={setFilters} />
      {statistics.total === 0
        ? <EmptyState title="No programmes available" />
        : <ProgrammeMatrix programmes={list} payments={data.payments} now={now} openProgramme={openProgramme} />}
    </section>
  </div>
}
