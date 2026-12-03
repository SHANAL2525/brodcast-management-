import { emptyBroadcastData } from '../domain/models'
import { describe, expect, it, vi } from 'vitest'
import { createBroadcastStorage, schemaVersion, storageKey } from '../storage/broadcastStorage'
import { createBroadcastStore } from './broadcastStore'

function memoryStorage(raw?: string) {
  const data = new Map<string, string>()
  if (raw !== undefined) data.set(storageKey, raw)
  const driver = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => { data.set(key, value) }),
  }
  return { driver, storage: createBroadcastStorage(() => driver) }
}

describe('broadcast persistence', () => {
  it('initializes an empty workspace without writing to storage', () => {
    const { driver, storage } = memoryStorage()
    const store = createBroadcastStore(storage)
    expect(store.getState()).toMatchObject({ status: 'ready', data: { programmes: [], employees: [] } })
    expect(driver.setItem).not.toHaveBeenCalled()
  })

  it('persists commits and restores data in a new store', () => {
    const { driver, storage } = memoryStorage()
    const store = createBroadcastStore(storage)
    const listener = vi.fn()
    store.subscribe(listener)
    store.commit(data => ({ ...data, employeeSequences: { ...data.employeeSequences, producer: 7 } }))

    expect(JSON.parse(driver.getItem(storageKey) ?? '')).toMatchObject({ version: schemaVersion })
    expect(createBroadcastStore(storage).getState()).toEqual(store.getState())
    expect(listener).toHaveBeenCalledOnce()
  })

  it.each(['invalid JSON', '{"version":2,"data":{}}', '{"version":1,"data":{}}'])(
    'preserves unreadable saved data (%s)',
    raw => {
      const { driver, storage } = memoryStorage(raw)
      const store = createBroadcastStore(storage)
      expect(store.getState().status).toBe('unavailable')
      expect(() => store.commit(data => ({ ...data }))).toThrow('could not be opened')
      expect(driver.getItem(storageKey)).toBe(raw)
    },
  )

  it('rejects malformed nested records without overwriting the original snapshot', () => {
    const raw = JSON.stringify({ version: schemaVersion, data: { ...emptyBroadcastData(), programmes: [{ id: 'broken' }] } })
    const { driver, storage } = memoryStorage(raw)
    const store = createBroadcastStore(storage)
    expect(store.getState().status).toBe('unavailable')
    expect(driver.getItem(storageKey)).toBe(raw)
    expect(driver.setItem).not.toHaveBeenCalled()
  })

  it('blocks a stale writer before storage events are delivered', () => {
    const { driver, storage } = memoryStorage()
    const primary = createBroadcastStore(storage)
    const other = createBroadcastStore(createBroadcastStorage(() => driver))
    primary.commit(data => ({ ...data, employeeSequences: { ...data.employeeSequences, producer: 9 } }))
    const saved = driver.getItem(storageKey)

    expect(() => other.commit(data => ({ ...data }))).toThrow('changed in another tab')
    expect(other.getState()).toMatchObject({ status: 'ready', conflict: true })
    expect(driver.getItem(storageKey)).toBe(saved)
    expect(createBroadcastStore(createBroadcastStorage(() => driver)).getState().data?.employeeSequences.producer).toBe(9)
  })

  it('warns about a change before the user attempts to save, then retains its visible state', () => {
    const { driver, storage } = memoryStorage()
    const store = createBroadcastStore(storage)
    driver.setItem(storageKey, JSON.stringify({ version: schemaVersion, data: emptyBroadcastData() }))
    const visible = store.getState().data
    store.checkForExternalChanges()
    expect(store.getState()).toMatchObject({ status: 'ready', conflict: true })
    expect(store.getState().data).toBe(visible)
  })

  it('keeps the prior state when a write fails and clears the error after retry', () => {
    const { driver, storage } = memoryStorage()
    const store = createBroadcastStore(storage)
    const previous = store.getState().data
    driver.setItem.mockImplementationOnce(() => { throw new Error('Quota exceeded') })
    expect(() => store.commit(data => ({ ...data }))).toThrow('could not be saved')
    expect(store.getState().data).toBe(previous)
    store.commit(data => ({ ...data }))
    expect(store.getState().error).toBeNull()
  })
})
