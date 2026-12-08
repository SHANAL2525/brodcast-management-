import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { EmptyState } from '../../shared/ui/EmptyState'
import { broadcastStore } from '../../state/browserStore'
import { Field, OverallHeading } from '../overall/OverallUI'
import { card, field } from '../overall/uiHelpers'
import { employeeRoles, roleLabels } from '../overall/operations'
import { EmployeeAvatar } from './EmployeeAvatar'

export function EmployeeEntry() {
  const data = useStore(broadcastStore, state => state.data)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const active = data?.employees.filter(employee => employee.active && (!role || employee.role === role)
    && `${employee.name} ${employee.code}`.toLowerCase().includes(search.trim().toLowerCase())) ?? []
  return <>
    <OverallHeading title="Employee profiles" />
    <p className="mb-4 text-sm text-neutral-600">Pick your name to see your work. This demo does not use sign-in.</p>
    <div className="mb-4 grid gap-3 sm:max-w-2xl sm:grid-cols-2">
      <Field label="Search employee profiles"><input className={field} type="search" placeholder="Name or employee code" value={search} onChange={event => setSearch(event.target.value)} /></Field>
      <Field label="Role"><select aria-label="Filter employee profiles by role" className={field} value={role} onChange={event => setRole(event.target.value)}>
        <option value="">All roles</option>{employeeRoles.map(item => <option key={item} value={item}>{roleLabels[item]}</option>)}
      </select></Field>
    </div>
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{active.map(employee => <li key={employee.id} className={card}>
      <Link to={`/employee/${encodeURIComponent(employee.code)}`} className="flex h-full items-start gap-3 p-4 hover:bg-red-50/50 focus-visible:outline-offset-[-3px]">
        <EmployeeAvatar key={employee.avatarUrl} employee={employee} />
        <div className="min-w-0"><p className="break-words font-semibold">{employee.name}</p>
          <p className="text-xs font-semibold text-red-800">{employee.code} · {roleLabels[employee.role]}</p>
          <p className="mt-1 text-sm text-neutral-700">{employee.designation}</p>
          <p className="text-xs text-neutral-600">{employee.channels.join(' · ')}</p>
        </div>
      </Link>
    </li>)}</ul>
    {!active.length && <EmptyState title={data ? 'No matching active profiles' : 'Employee profiles unavailable'} />}
  </>
}
