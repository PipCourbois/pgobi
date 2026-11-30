/**
 * useTsne Hook
 *
 * Runs t-SNE on the currently loaded dataset for the given columns.
 * Results are cached per dataset, column set and perplexity.
 */

import { useQuery } from '@tanstack/react-query'
import { fetchTsne } from '../lib/api/projections'
import { useDatasetStore } from '../stores/datasetStore'

export function useTsne(columns: string[], perplexity: number) {
  const currentDatasetId = useDatasetStore((state) => state.currentDatasetId)

  return useQuery({
    queryKey: ['dataset', currentDatasetId, 'tsne', columns, perplexity],
    queryFn: () =>
      fetchTsne({
        datasetId: currentDatasetId as string,
        columns,
        perplexity,
      }),
    enabled: currentDatasetId !== null && columns.length >= 2,
    staleTime: Infinity,
  })
}
