/**
 * Tests for datasetStore
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { useDatasetStore } from './datasetStore'

describe('datasetStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    useDatasetStore.setState({
      currentDatasetId: null,
      metadata: null,
      preview: null,
    })
  })

  it('should initialize with null state', () => {
    const state = useDatasetStore.getState()
    expect(state.currentDatasetId).toBeNull()
    expect(state.metadata).toBeNull()
    expect(state.preview).toBeNull()
  })

  it('should set dataset with metadata and preview', () => {
    const mockDataset = {
      id: 'test-123',
      metadata: {
        filename: 'test.csv',
        row_count: 100,
        column_count: 3,
        columns: ['col1', 'col2', 'col3'],
        dtypes: {
          col1: 'float64',
          col2: 'int64',
          col3: 'object',
        },
      },
      preview: {
        head: [{ col1: 1.0, col2: 10, col3: 'a' }],
        tail: [{ col1: 2.0, col2: 20, col3: 'b' }],
      },
    }

    useDatasetStore.getState().setDataset(mockDataset)

    const state = useDatasetStore.getState()
    expect(state.currentDatasetId).toBe('test-123')
    expect(state.metadata).toEqual(mockDataset.metadata)
    expect(state.preview).toEqual(mockDataset.preview)
  })

  it('should clear dataset', () => {
    // First set a dataset
    const mockDataset = {
      id: 'test-123',
      metadata: {
        filename: 'test.csv',
        row_count: 100,
        column_count: 3,
        columns: ['col1', 'col2', 'col3'],
        dtypes: {
          col1: 'float64',
          col2: 'int64',
          col3: 'object',
        },
      },
      preview: {
        head: [{ col1: 1.0, col2: 10, col3: 'a' }],
        tail: [{ col1: 2.0, col2: 20, col3: 'b' }],
      },
    }

    useDatasetStore.getState().setDataset(mockDataset)
    expect(useDatasetStore.getState().currentDatasetId).toBe('test-123')

    // Then clear it
    useDatasetStore.getState().clearDataset()

    const state = useDatasetStore.getState()
    expect(state.currentDatasetId).toBeNull()
    expect(state.metadata).toBeNull()
    expect(state.preview).toBeNull()
  })
})
