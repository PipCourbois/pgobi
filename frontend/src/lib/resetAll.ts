/**
 * Reset All: put every saved store back to its starting state and forget what was saved.
 *
 * Each store's reset writes its starting state to localStorage first. Other open tabs
 * hear those writes (see main.tsx) and return to their starting state too. The saved
 * keys are then removed, so nothing is left behind after a refresh.
 *
 * The uploaded dataset stays on the server; only this browser forgets it.
 */

import { useActivityStore } from '../stores/activityStore'
import { useBrushStore } from '../stores/brushStore'
import { useDatasetStore } from '../stores/datasetStore'
import { useEncodingStore } from '../stores/encodingStore'
import { useVisualizationStore } from '../stores/visualizationStore'
import { useWorkspaceStore } from '../stores/workspaceStore'
import { useTransformStore } from '../stores/transformStore'
import { useLabelStore } from '../stores/labelStore'

/** Every localStorage key the app saves */
export const SAVED_STORAGE_KEYS = [
  'pgobi-dataset',
  'pgobi-visualization-state',
  'pgobi-workspace',
  'pgobi_activity_log',
  'pgobi-encodings',
  'pgobi-brushes',
  'pgobi-transforms',
  'pgobi-labels',
] as const

export function resetAllState(): void {
  useDatasetStore.getState().clearDataset()
  useVisualizationStore.getState().reset()
  useWorkspaceStore.getState().resetWorkspace()
  useActivityStore.getState().clearLog()
  useEncodingStore.getState().resetEncodings()
  useBrushStore.getState().reset()
  useTransformStore.getState().resetTransforms()
  useLabelStore.getState().resetLabels()

  for (const key of SAVED_STORAGE_KEYS) {
    window.localStorage.removeItem(key)
  }
}
