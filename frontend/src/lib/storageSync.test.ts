import { describe, it, expect, vi } from 'vitest'
import { syncWithOtherTabs } from './storageSync'

function fakePersistApi() {
  return { rehydrate: vi.fn() }
}

describe('syncWithOtherTabs', () => {
  it('reloads the store when another tab saves its key', () => {
    const api = fakePersistApi()
    const stop = syncWithOtherTabs('pgobi-workspace', api)

    window.dispatchEvent(new StorageEvent('storage', { key: 'pgobi-workspace' }))

    expect(api.rehydrate).toHaveBeenCalledTimes(1)
    stop()
  })

  it('ignores changes to other keys', () => {
    const api = fakePersistApi()
    const stop = syncWithOtherTabs('pgobi-workspace', api)

    window.dispatchEvent(new StorageEvent('storage', { key: 'pgobi-dataset' }))

    expect(api.rehydrate).not.toHaveBeenCalled()
    stop()
  })

  it('stops listening after cleanup', () => {
    const api = fakePersistApi()
    const stop = syncWithOtherTabs('pgobi-workspace', api)
    stop()

    window.dispatchEvent(new StorageEvent('storage', { key: 'pgobi-workspace' }))

    expect(api.rehydrate).not.toHaveBeenCalled()
  })
})
