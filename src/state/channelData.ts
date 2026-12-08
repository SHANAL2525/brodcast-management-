import { useMemo } from 'react'
import { useStore } from 'zustand'
import type { BroadcastData } from '../domain/models'
import { broadcastStore } from './browserStore'
import { useChannelPreference, type ChannelScope } from './channelPreference'

export function scopeBroadcastData(data: BroadcastData, scope: ChannelScope): BroadcastData {
  if (scope === 'both') return data
  const programmes = data.programmes.filter(programme => programme.channel === scope)
  const employees = data.employees.filter(employee => employee.channels.includes(scope))
  const programmeIds = new Set(programmes.map(programme => programme.id))
  const employeeIds = new Set(employees.map(employee => employee.id))
  return {
    ...data, programmes, employees,
    payments: data.payments.filter(item => programmeIds.has(item.programmeId)),
    notifications: data.notifications.filter(item => !item.programmeId || programmeIds.has(item.programmeId)),
    activity: data.activity.filter(item => item.entity.type === 'programme'
      ? programmeIds.has(item.entity.id) : employeeIds.has(item.entity.id)),
  }
}

export function useChannelData() {
  const data = useStore(broadcastStore, state => state.data)
  const scope = useChannelPreference(state => state.scope)
  return useMemo(() => data ? scopeBroadcastData(data, scope) : null, [data, scope])
}
