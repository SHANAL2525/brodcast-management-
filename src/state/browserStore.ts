import { createBroadcastStorage } from '../storage/broadcastStorage'
import { createBroadcastStore } from './broadcastStore'

import { createSampleData } from '../storage/sampleData'

export const broadcastStore = createBroadcastStore(
  createBroadcastStorage(() => window.localStorage, createSampleData),
)
