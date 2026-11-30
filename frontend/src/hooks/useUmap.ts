/**
 * useUmap Hook
 *
 * Runs UMAP on the currently loaded dataset for the given columns and settings.
 * Results are cached per dataset, column set and settings.
 */

import { useQuery } from '@tanstack/react-query'
import { fetchUmap } from '../lib/api/projections'
import { useDatasetStore } from '../stores/datasetStore'

export function useUmap(columns: string[], nNeighbors: number, minDist: number) {
  const currentDatasetId = useDatasetStore((state) => state.currentDatasetId)

  return useQuery({
    queryKey: ['dataset', currentDatasetId, 'umap', columns, nNeighbors, minDist],
    queryFn: () =>
      fetchUmap({
        datasetId: currentDatasetId as string,
        columns,
        nNeighbors,
        minDist,
      }),
    enabled: currentDatasetId !== null && columns.length >= 2,
    staleTime: Infinity,
  })
}
