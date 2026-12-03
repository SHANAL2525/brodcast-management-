import { emptyBroadcastData, type BroadcastData } from '../domain/models'
import { isBroadcastData } from './snapshotValidation'

export const storageKey = 'broadcast-management'
export const schemaVersion = 1
export const storageConflictMessage = 'This workspace changed in another tab. Reload this tab to use the latest saved data before making changes.'

export class StorageConflict extends Error {
  constructor() {
    super(storageConflictMessage)
  }
}

export interface BroadcastStorage {
  load(): BroadcastData
  save(data: BroadcastData): void
  hasExternalChange?(): boolean
}

export interface StorageDriver {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function decode(raw: string): BroadcastData {
  const snapshot = JSON.parse(raw) as { version?: unknown; data?: unknown } | null
  if (snapshot?.version !== schemaVersion || !isBroadcastData(snapshot.data)) {
    throw new Error('The saved data uses an unsupported version or has an invalid structure.')
  }
  return snapshot.data
}

export function createBroadcastStorage(resolveDriver: () => StorageDriver,
  initialize?: () => BroadcastData,
): BroadcastStorage {
  let baseline: string | null = null

  function write(driver: StorageDriver, data: BroadcastData) {
    const next = JSON.stringify({ version: schemaVersion, data })
    if (driver.getItem(storageKey) !== baseline) throw new StorageConflict()
    driver.setItem(storageKey, next)
    baseline = next
  }

  return {
    load() {
      const driver = resolveDriver()
      baseline = driver.getItem(storageKey)
      if (baseline !== null) return decode(baseline)
      const data = initialize?.() ?? emptyBroadcastData()
      if (initialize) write(driver, data)
      return data
    },
    save(data) {
      write(resolveDriver(), data)
    },
    hasExternalChange() {
      return resolveDriver().getItem(storageKey) !== baseline
    },
  }
}
