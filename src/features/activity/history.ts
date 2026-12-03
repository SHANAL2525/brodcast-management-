import type { ActivityEntry } from '../../domain/models'

export function entityHistory(activity: ActivityEntry[], entity: ActivityEntry['entity']) {
  return activity.filter(entry => entry.entity.type === entity.type && entry.entity.id === entity.id)
    .sort((first, second) => first.at.localeCompare(second.at))
}
