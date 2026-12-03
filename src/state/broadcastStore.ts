import { createStore } from 'zustand/vanilla'
import type { BroadcastData } from '../domain/models'
import { StorageConflict, storageConflictMessage, type BroadcastStorage } from '../storage/broadcastStorage'

type StoreState =
  | { status: 'ready'; data: BroadcastData; error: string | null; conflict?: true }
  | { status: 'unavailable'; data: null; error: string }

// Feature commands compute a single immutable snapshot before commit. Keep the
// write boundary here so storage failure cannot publish a partial update.
export function createBroadcastStore(storage: BroadcastStorage) {
  let initial: StoreState
  try {
    initial = { status: 'ready', data: storage.load(), error: null }
  } catch {
    initial = {
      status: 'unavailable', data: null,
      error: 'Saved broadcast data could not be opened. Check browser storage access or restore a compatible backup.',
    }
  }

  const store = createStore<StoreState>()(() => initial)
  return {
    getState: store.getState,
    getInitialState: store.getInitialState,
    subscribe: store.subscribe,
    checkForExternalChanges() {
      const current = store.getState()
      if (current.status !== 'ready' || current.conflict) return
      try {
        if (storage.hasExternalChange?.()) store.setState({ ...current, error: storageConflictMessage, conflict: true })
      } catch {
        // The next attempted write will report an inaccessible storage driver.
      }
    },
    commit(update: (current: Readonly<BroadcastData>) => BroadcastData) {
      const current = store.getState()
      if (current.status === 'unavailable' || current.conflict) throw new Error(current.error ?? storageConflictMessage)

      const next = update(current.data)
      if (next === current.data) return
      try {
        storage.save(next)
      } catch (failure) {
        if (failure instanceof StorageConflict) {
          store.setState({ ...current, error: failure.message, conflict: true })
          throw failure
        }
        const error = 'The change could not be saved. Check that browser storage is available and try again.'
        store.setState({ ...current, error })
        throw new Error(error, { cause: failure })
      }
      store.setState({ status: 'ready', data: next, error: null })
    },
  }
}
