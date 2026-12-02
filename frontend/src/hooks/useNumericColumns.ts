/**
 * useNumericColumns Hook
 *
 * The numeric columns the plots can use: the dataset's own numeric columns, then the
 * columns made by variable transformations. Every column picker reads this list.
 */

import { useMemo } from 'react'
import { useDatasetStore } from '../stores/datasetStore'
import { useTransformStore } from '../stores/transformStore'
import { numericColumnNames } from '../lib/transformations'

const NUMERIC_DTYPES = ['float64', 'int64']

export function useNumericColumns(): string[] {
  const metadata = useDatasetStore((state) => state.metadata)
  const transforms = useTransformStore((state) => state.transforms)

  return useMemo(() => {
    const base = metadata
      ? Object.entries(metadata.dtypes)
          .filter(([, dtype]) => NUMERIC_DTYPES.includes(dtype))
          .map(([column]) => column)
      : []
    return numericColumnNames(base, transforms)
  }, [metadata, transforms])
}
