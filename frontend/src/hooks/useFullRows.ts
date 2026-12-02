/**
 * useFullRows Hook
 *
 * Fetches every row of the currently loaded dataset.
 * Returns undefined until the rows arrive, so callers can fall back to the preview.
 * Transformed columns (see transformStore) are included.
 *
 * Usage:
 *   const fullRows = useFullRows()
 *   const rows = fullRows ?? [...preview.head, ...preview.tail]
 */

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchFullDataset } from '../lib/api/datasets'
import { useDatasetStore } from '../stores/datasetStore'
import { useTransformStore } from '../stores/transformStore'
import { deriveColumns } from '../lib/transformations'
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

  const transforms = useTransformStore((state) => state.transforms)

  // Transformed columns are added to every row, so all plots can use them
  return useMemo(() => (data ? deriveColumns(data.rows, transforms) : undefined), [data, transforms])
}
