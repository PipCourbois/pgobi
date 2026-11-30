/**
 * useFullRows Hook
 *
 * Fetches every row of the currently loaded dataset.
 * Returns undefined until the rows arrive, so callers can fall back to the preview.
 *
 * Usage:
 *   const fullRows = useFullRows()
 *   const rows = fullRows ?? [...preview.head, ...preview.tail]
 */

import { useQuery } from '@tanstack/react-query'
import { fetchFullDataset } from '../lib/api/datasets'
import { useDatasetStore } from '../stores/datasetStore'
import type { RowData } from '../types/dataset'

export function useFullRows(): RowData[] | undefined {
  const currentDatasetId = useDatasetStore((state) => state.currentDatasetId)

  const { data } = useQuery({
    queryKey: ['dataset', currentDatasetId, 'full'],
    queryFn: () => fetchFullDataset(currentDatasetId as string),
    enabled: currentDatasetId !== null,
    // A dataset's rows never change once uploaded
    staleTime: Infinity,
  })

  return data?.rows
}
