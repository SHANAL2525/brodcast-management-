import type { Actor, Assignment, BroadcastData, Channel, EmployeeRole, Programme } from '../../domain/models'

export function assignedProgrammes(programmes: Programme[], employeeId: string): Programme[] {
  return programmes.filter(programme =>
    Object.values(programme.assignments).some(assignment => assignment.employeeId === employeeId),
  )
}

export function makeAssignment(
  employees: BroadcastData['employees'], employeeId: string, role: EmployeeRole,
  channel: Channel, actor: Actor, at: string,
): Assignment {
  const candidate = employees.find(employee => employee.id === employeeId)
  if (!candidate?.active || candidate.role !== role || !candidate.channels.includes(channel)) {
    throw new Error('Choose an active employee with the required role and channel.')
  }
  return { employeeId, assignedAt: at, assignedBy: actor }
}
