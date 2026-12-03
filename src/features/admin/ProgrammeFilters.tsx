import { Search } from 'lucide-react'
import { useId } from 'react'
import { channels } from '../../domain/models'
import { emptyFilters, type Filters } from './monitoring'

export function ProgrammeFilters({ filters, setFilters }: { filters: Filters; setFilters: (values: Filters) => void }) {
  const filterId = useId()
  return (
    <form role="search" className="flex flex-wrap items-end gap-3 border-b border-neutral-200 px-4 py-3" onSubmit={event => event.preventDefault()}>
      <label className="min-w-0 basis-full sm:basis-auto sm:grow">
        <span className="filter-label">Programme search</span>
        <span className="relative block">
          <Search aria-hidden="true" size={16} className="pointer-events-none absolute top-2.5 left-2.5 text-neutral-500" />
          <input className="field w-full pl-8" placeholder="Search by name or ID" type="search" value={filters.search}
            onChange={event => setFilters({ ...filters, search: event.target.value })} />
        </span>
      </label>
      <label>
        <span id={`${filterId}-0`} className="filter-label">Channel</span>
        <select aria-labelledby={`${filterId}-0`} className="field" value={filters.channel} onChange={event => setFilters({ ...filters, channel: event.target.value as Filters['channel'] })}>
          <option value="">All channels</option>
          {channels.map(channel => <option key={channel}>{channel}</option>)}
        </select>
      </label>
      <label>
        <span id={`${filterId}-1`} className="filter-label">Programme type</span>
        <select aria-labelledby={`${filterId}-1`} className="field" value={filters.type} onChange={event => setFilters({ ...filters, type: event.target.value as Filters['type'] })}>
          <option value="">All types</option><option>Indoor</option><option>Outdoor</option>
        </select>
      </label>
      <label>
        <span id={`${filterId}-2`} className="filter-label">Production status</span>
        <select aria-labelledby={`${filterId}-2`} className="field" value={filters.status} onChange={event => setFilters({ ...filters, status: event.target.value as Filters['status'] })}>
          <option value="">All statuses</option><option value="active">Active</option><option value="complete">Completed</option>
        </select>
      </label>
      <button type="button" className="secondary-button" onClick={() => setFilters(emptyFilters)}>Clear filters</button>
    </form>
  )
}
