import { describe, it, expect } from 'vitest'
import { describeEvent } from './activityFormat'
import type { ActivityEvent } from '../types/activity'

function event(partial: Pick<ActivityEvent, 'type' | 'payload'>): ActivityEvent {
  return { id: 'test-id', timestamp: 0, ...partial } as ActivityEvent
}

describe('describeEvent', () => {
  it('describes a dataset upload with its size', () => {
    const text = describeEvent(
      event({
        type: 'dataset_upload',
        payload: { filename: 'iris.csv', rowCount: 150, columnCount: 5 },
      })
    )

    expect(text).toBe('Uploaded iris.csv (150 rows, 5 columns)')
  })

  it('describes an axis change', () => {
    const text = describeEvent(
      event({ type: 'axis_change', payload: { axis: 'x', column: 'temperature' } })
    )

    expect(text).toBe('Set X axis to temperature')
  })

  it('describes clearing an encoding', () => {
    const text = describeEvent(
      event({ type: 'encoding_change', payload: { encoding: 'color', column: null } })
    )

    expect(text).toBe('Cleared color encoding')
  })

  it('describes a brush selection with its count', () => {
    const text = describeEvent(
      event({ type: 'brush_selection', payload: { pointIds: [1, 2, 3], count: 3 } })
    )

    expect(text).toBe('Selected 3 points')
  })

  it('uses the singular for one selected point', () => {
    const text = describeEvent(
      event({ type: 'brush_selection', payload: { pointIds: [7], count: 1 } })
    )

    expect(text).toBe('Selected 1 point')
  })

  it('describes clearing the brush', () => {
    expect(describeEvent(event({ type: 'brush_clear', payload: {} }))).toBe('Cleared brush')
  })

  it('describes a plot export with its format', () => {
    const text = describeEvent(
      event({ type: 'plot_export', payload: { plot: 'splom', format: 'png' } })
    )

    expect(text).toBe('Exported splom as PNG')
  })
})
