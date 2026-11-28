/**
 * useDatasetUpload Hook
 *
 * TanStack Query mutation hook for uploading CSV files to the backend.
 *
 * Features:
 * - Calls POST /api/datasets endpoint
 * - Updates datasetStore on success
 * - Provides loading and error states
 * - Returns mutation function for use in components
 *
 * Usage:
 *   const { mutate, isPending, error } = useDatasetUpload()
 *   mutate(file, {
 *     onSuccess: (data) => { ... },
 *     onError: (error) => { ... }
 *   })
 */

import { useMutation } from '@tanstack/react-query'
import { uploadDataset } from '../lib/api/datasets'
import { useDatasetStore } from '../stores/datasetStore'
import { useActivityStore } from '../stores/activityStore'
import type { UploadResponse } from '../types/dataset'

/**
 * Custom hook for dataset upload mutation
 */
export function useDatasetUpload() {
  const setDataset = useDatasetStore((state) => state.setDataset)
  const logEvent = useActivityStore((state) => state.logEvent)

  return useMutation<UploadResponse, Error, File>({
    mutationFn: uploadDataset,
    onSuccess: (data) => {
      // Update the dataset store with the uploaded dataset
      setDataset(data.dataset)

      // Log successful upload to activity store
      logEvent({
        type: 'dataset_upload',
        payload: {
          filename: data.dataset.metadata.filename,
          rowCount: data.dataset.metadata.row_count,
          columnCount: data.dataset.metadata.column_count,
        },
      })
    },
  })
}
