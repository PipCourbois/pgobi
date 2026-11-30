/**
 * Dataset Store - Manages current dataset state
 *
 * This store holds the currently loaded dataset's metadata and preview.
 * When a dataset is uploaded, the response from the backend is stored here
 * and made available to all components that need it.
 *
 * The state is persisted to localStorage so a page refresh keeps the
 * loaded dataset instead of returning to the upload page.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Dataset, Metadata, Preview } from '../types/dataset'

interface DatasetState {
  // Current dataset ID (null when no dataset loaded)
  currentDatasetId: string | null

  // Dataset metadata (row count, columns, dtypes, etc.)
  metadata: Metadata | null

  // Dataset preview (head + tail rows)
  preview: Preview | null

  // Actions
  setDataset: (dataset: Dataset) => void
  clearDataset: () => void
}

/**
 * Dataset store
 *
 * Usage:
 *   const { currentDatasetId, metadata, preview, setDataset, clearDataset } = useDatasetStore()
 *
 *   // After successful upload:
 *   setDataset(response.dataset)
 *
 *   // To clear (e.g., "New Dataset" button):
 *   clearDataset()
 */
export const useDatasetStore = create<DatasetState>()(
  persist(
    (set) => ({
      currentDatasetId: null,
      metadata: null,
      preview: null,

      setDataset: (dataset: Dataset) =>
        set({
          currentDatasetId: dataset.id,
          metadata: dataset.metadata,
          preview: dataset.preview,
        }),

      clearDataset: () =>
        set({
          currentDatasetId: null,
          metadata: null,
          preview: null,
        }),
    }),
    { name: 'pgobi-dataset' }
  )
)
