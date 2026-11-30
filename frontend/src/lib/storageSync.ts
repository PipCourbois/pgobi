/**
 * Keep a zustand store in step with other browser tabs.
 *
 * Each tab saves its state to localStorage. When another tab writes that key,
 * the browser fires a 'storage' event here, and the store reloads what was saved.
 */

export interface RehydratingPersistApi {
  rehydrate: () => unknown
}

/** Listen for changes to one saved key. Returns a function that stops listening. */
export function syncWithOtherTabs(storageKey: string, persistApi: RehydratingPersistApi): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === storageKey) {
      persistApi.rehydrate()
    }
  }

  window.addEventListener('storage', handleStorage)
  return () => window.removeEventListener('storage', handleStorage)
}
