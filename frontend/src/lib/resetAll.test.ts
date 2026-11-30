/**
 * Tests for resetAllState: every saved store returns to its starting state and
 * every saved localStorage key is removed.
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { resetAllState, SAVED_STORAGE_KEYS } from './resetAll'
import { useActivityStore } from '../stores/activityStore'
import { useBrushStore } from '../stores/brushStore'
import { useDatasetStore } from '../stores/datasetStore'
import { useEncodingStore } from '../stores/encodingStore'
import { useVisualizationStore } from '../stores/visualizationStore'
import { useWorkspaceStore } from '../stores/workspaceStore'
import { defaultEncodings } from './encodings'

describe('resetAllState', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  function fillEverything(): void {
    useDatasetStore.setState({
      currentDatasetId: 'abc',
      metadata: {
        filename: 'x.csv',
        row_count: 1,
        column_count: 1,
        columns: ['a'],
        dtypes: { a: 'float64' },
      },
      preview: { head: [], tail: [] },
    })
    useVisualizationStore.setState({ xAxis: 'a', yAxis: 'b', brushedPointIds: [1, 2] })
    useWorkspaceStore.getState().addPage('Extra page')
    useEncodingStore.getState().setEncodings({ colour: 'a' } as never)
    useBrushStore.getState().addBrush([0, 1], useBrushStore.getState().brushStyle)
  }

  it('returns every saved store to its starting state', () => {
    fillEverything()

    resetAllState()

    expect(useDatasetStore.getState().currentDatasetId).toBeNull()
    expect(useVisualizationStore.getState().xAxis).toBeNull()
    expect(useVisualizationStore.getState().brushedPointIds).toEqual([])
    expect(useWorkspaceStore.getState().workspace.pages).toHaveLength(1)
    expect(useActivityStore.getState().events).toEqual([])
    expect(useEncodingStore.getState().encodings).toEqual(defaultEncodings())
    expect(useBrushStore.getState().brushes).toEqual([])
  })

  it('removes every saved key from localStorage', () => {
    fillEverything()
    for (const key of SAVED_STORAGE_KEYS) {
      window.localStorage.setItem(key, '{}')
    }

    resetAllState()

    for (const key of SAVED_STORAGE_KEYS) {
      expect(window.localStorage.getItem(key)).toBeNull()
    }
  })
})
