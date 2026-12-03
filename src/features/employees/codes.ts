import type { EmployeeRole } from '../../domain/models'

const prefixes: Record<EmployeeRole, string> = {
  producer: 'PRD', editor: 'EDT', socialMedia: 'SMD',
}

export function employeeCode(role: EmployeeRole, sequence: number): string {
  return `${prefixes[role]}-${String(sequence).padStart(3, '0')}`
}
