import { create } from 'zustand'
import type { Channel } from '../domain/models'

export type ChannelScope = 'both' | Channel
export const channelPreferenceKey = 'broadcast-management.channel'

type PreferenceStorage = Pick<Storage, 'getItem' | 'setItem'>

export function createChannelPreference(resolveStorage: () => PreferenceStorage) {
  let initial: ChannelScope = 'both'
  try {
    const saved = resolveStorage().getItem(channelPreferenceKey)
    if (saved === 'APLUS TV' || saved === 'CHANNEL ONE') initial = saved
  } catch {
    // Channel switching remains available when storage is blocked.
  }
  return create<{ scope: ChannelScope; select: (scope: ChannelScope) => void }>(set => ({
    scope: initial,
    select: scope => {
      set({ scope })
      try {
        resolveStorage().setItem(channelPreferenceKey, scope)
      } catch {
        // Leave the current tab selection in place.
      }
    },
  }))
}

export const useChannelPreference = createChannelPreference(() => window.localStorage)
