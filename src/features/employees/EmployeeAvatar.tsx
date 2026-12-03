import { useState } from 'react'
import type { Employee } from '../../domain/models'

export function EmployeeAvatar({ employee, large }: { employee: Employee; large?: boolean }) {
  const [failed, setFailed] = useState(false)
  const initials = employee.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
  return <span className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-red-50 font-bold text-red-800 ${large ? 'size-14 text-lg' : 'size-10 text-sm'}`} aria-hidden="true">
    {employee.avatarUrl && !failed
      ? <img className="size-full object-cover" src={employee.avatarUrl} referrerPolicy="no-referrer" alt="" onError={() => setFailed(true)} />
      : initials}
  </span>
}
