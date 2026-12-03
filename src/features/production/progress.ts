import { stages, type Programme } from '../../domain/models'

export function shootingProgress(programme: Programme) {
  const completed = programme.shootings.filter(shooting => shooting.completedAt !== undefined).length
  const planned = programme.shootings.length
  return { completed, planned, done: planned > 0 && completed === planned }
}

export function productionComplete(programme: Programme): boolean {
  return shootingProgress(programme).done &&
    stages.every(stage => stage === 'shooting' || programme.production[stage].status === 'completed')
}
