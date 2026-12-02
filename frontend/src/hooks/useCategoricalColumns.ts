/**
 * useCategoricalColumns Hook
 *
 * The text (categorical) columns of the dataset, as the dataset itself types them.
 */

import { useMemo } from 'react'
import { useDatasetStore } from '../stores/datasetStore'

export function useCategoricalColumns(): string[] {
  const metadata = useDatasetStore((state) => state.metadata)

  return useMemo(
    () =>
      metadata
        ? Object.entries(metadata.dtypes)
            .filter(([, dtype]) => dtype === 'object')
            .map(([column]) => column)
        : [],
    [metadata]
  )
}
