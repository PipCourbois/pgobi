/**
 * Tests for visualizationStore
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { useVisualizationStore } from './visualizationStore'

describe('visualizationStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    useVisualizationStore.getState().reset()
  })

  it('should initialize with null/empty state', () => {
    const state = useVisualizationStore.getState()
    expect(state.xAxis).toBeNull()
    expect(state.yAxis).toBeNull()
    expect(state.colorEncoding).toBeNull()
    expect(state.sizeEncoding).toBeNull()
    expect(state.brushedPointIds).toEqual([])
  })

  it('should set X axis', () => {
    useVisualizationStore.getState().setXAxis('col1')
    expect(useVisualizationStore.getState().xAxis).toBe('col1')
  })

  it('should set Y axis', () => {
    useVisualizationStore.getState().setYAxis('col2')
    expect(useVisualizationStore.getState().yAxis).toBe('col2')
  })

  it('should set color encoding', () => {
    useVisualizationStore.getState().setColorEncoding('category')
    expect(useVisualizationStore.getState().colorEncoding).toBe('category')
  })

  it('should set size encoding', () => {
    useVisualizationStore.getState().setSizeEncoding('value')
    expect(useVisualizationStore.getState().sizeEncoding).toBe('value')
  })

  it('should set brushed points', () => {
    const pointIds = [1, 5, 10, 15]
    useVisualizationStore.getState().setBrushedPoints(pointIds)
    expect(useVisualizationStore.getState().brushedPointIds).toEqual(pointIds)
  })

  it('should clear brush selection', () => {
    // First set some points
    useVisualizationStore.getState().setBrushedPoints([1, 2, 3])
    expect(useVisualizationStore.getState().brushedPointIds).toEqual([1, 2, 3])

    // Then clear
    useVisualizationStore.getState().clearBrush()
    expect(useVisualizationStore.getState().brushedPointIds).toEqual([])
  })

  it('should reset all state', () => {
    // Set all values
    const store = useVisualizationStore.getState()
    store.setXAxis('col1')
    store.setYAxis('col2')
    store.setColorEncoding('category')
    store.setSizeEncoding('value')
    store.setBrushedPoints([1, 2, 3])

    // Verify they're set
    expect(useVisualizationStore.getState().xAxis).toBe('col1')
    expect(useVisualizationStore.getState().yAxis).toBe('col2')
    expect(useVisualizationStore.getState().colorEncoding).toBe('category')
    expect(useVisualizationStore.getState().sizeEncoding).toBe('value')
    expect(useVisualizationStore.getState().brushedPointIds).toEqual([1, 2, 3])

    // Reset
    store.reset()

    // Verify all cleared
    const state = useVisualizationStore.getState()
    expect(state.xAxis).toBeNull()
    expect(state.yAxis).toBeNull()
    expect(state.colorEncoding).toBeNull()
    expect(state.sizeEncoding).toBeNull()
    expect(state.brushedPointIds).toEqual([])
  })
})
