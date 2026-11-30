/**
 * usePca Hook
 *
 * Runs PCA on the currently loaded dataset for the given columns.
 * Results are cached per dataset and column set.
 */

import { useQuery } from '@tanstack/react-query'
import { fetchPca } from '../lib/api/projections'
import { useDatasetStore } from '../stores/datasetStore'

export function usePca(columns: string[], nComponents: number) {
  const currentDatasetId = useDatasetStore((state) => state.currentDatasetId)

  return useQuery({
    queryKey: ['dataset', currentDatasetId, 'pca', columns, nComponents],
    queryFn: () =>
      fetchPca({
        datasetId: currentDatasetId as string,
        columns,
        nComponents,
      }),
    enabled: currentDatasetId !== null && columns.length >= 2,
    staleTime: Infinity,
  })
}
