import type { Notification, NotificationRecipient } from '../../domain/models'

export function notificationsFor(notifications: Notification[], recipient: NotificationRecipient) {
  return notifications.filter(({ recipient: target }) => {
    if (target.kind === 'employee') {
      return recipient.kind === 'employee' && target.employeeId === recipient.employeeId
    }
    return target.kind === recipient.kind
  })
}
