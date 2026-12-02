/**
 * usePlotRows Hook
 *
 * The rows a plot draws: every row once loaded (with transformed columns), otherwise the preview.
 */

import { useMemo } from 'react'
import { useDatasetStore } from '../stores/datasetStore'
import { useFullRows } from './useFullRows'
import type { RowData } from '../types/dataset'

export function usePlotRows(): RowData[] {
  const fullRows = useFullRows()
  const preview = useDatasetStore((state) => state.preview)

  return useMemo(
    () => fullRows ?? (preview ? [...preview.head, ...preview.tail] : []),
    [fullRows, preview]
  )
}
