/**
 * useEmbeddingBrush Hook
 *
 * The brushing hook every plot uses. Each brush adds a brush to the brush list,
 * with the style chosen in the brush style bar. Rows keep the style of the most
 * recent brush that holds them. Each brush is logged.
 *
 * (The name is kept from the embedding plots, which were the first to use it.)
 */

import { useCallback, useMemo } from 'react'
import { useBrushStore } from '../stores/brushStore'
import { useActivityStore } from '../stores/activityStore'
import { brushedRows, brushStylesByRow } from '../lib/brushes'

export function useEmbeddingBrush() {
  const brushes = useBrushStore((state) => state.brushes)
  const brushStyle = useBrushStore((state) => state.brushStyle)
  const addBrush = useBrushStore((state) => state.addBrush)
  const logEvent = useActivityStore((state) => state.logEvent)

  const brushedPointIds = useMemo(() => brushedRows(brushes), [brushes])
  const brushStyles = useMemo(() => brushStylesByRow(brushes), [brushes])

  // An empty brush (a click without a drag) selects nothing, so it adds no brush
  const handleBrushEnd = useCallback(
    (selectedIndices: number[]) => {
      if (selectedIndices.length === 0) return
      addBrush(selectedIndices, brushStyle)
      logEvent({
        type: 'brush_selection',
        payload: {
          pointIds: selectedIndices,
          count: selectedIndices.length,
        },
      })
    },
    [addBrush, brushStyle, logEvent]
  )

  const removeRows = useBrushStore((state) => state.removeRows)

  // Subtractive selection: the chosen rows leave every brush, and the removal is logged
  const handleRemove = useCallback(
    (selectedIndices: number[]) => {
      if (selectedIndices.length === 0) return
      removeRows(selectedIndices)
      logEvent({
        type: 'brush_selection',
        payload: {
          pointIds: selectedIndices,
          count: selectedIndices.length,
          combine: 'remove',
        },
      })
    },
    [removeRows, logEvent]
  )

  return { brushedPointIds, brushStyles, handleBrushEnd, handleRemove }
}
