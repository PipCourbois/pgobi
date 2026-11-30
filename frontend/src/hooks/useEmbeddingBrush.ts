/**
 * useEmbeddingBrush Hook
 *
 * Shares brush selection between embedding plots (PCA, t-SNE, UMAP, grand tour)
 * and the other views. Selections are stored in the visualization store, so a
 * brush in one plot highlights the same rows everywhere, and each one is logged.
 */

import { useCallback } from 'react'
import { useVisualizationStore } from '../stores/visualizationStore'
import { useActivityStore } from '../stores/activityStore'

export function useEmbeddingBrush() {
  const brushedPointIds = useVisualizationStore((state) => state.brushedPointIds)
  const setBrushedPoints = useVisualizationStore((state) => state.setBrushedPoints)
  const logEvent = useActivityStore((state) => state.logEvent)

  const handleBrushEnd = useCallback(
    (selectedIndices: number[]) => {
      setBrushedPoints(selectedIndices)
      logEvent({
        type: 'brush_selection',
        payload: {
          pointIds: selectedIndices,
          count: selectedIndices.length,
        },
      })
    },
    [setBrushedPoints, logEvent]
  )

  return { brushedPointIds, handleBrushEnd }
}
