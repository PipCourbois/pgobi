import { describe, expect, it } from 'vitest'
import type { ActivityEvent } from '../types/activity'
import { withoutBrushRows } from './activityStore'

const brushEvent = (payload: object): ActivityEvent =>
  ({ id: 'e1', timestamp: 1, type: 'brush_selection', payload }) as ActivityEvent

describe('withoutBrushRows', () => {
  it('drops the row list from a version 1 brush event and keeps its count', () => {
    const [migrated] = withoutBrushRows([brushEvent({ pointIds: [1, 2, 3], count: 3 })])

    expect(migrated.payload).toEqual({ count: 3 })
  })

  it('keeps the remove flag on a subtractive brush event', () => {
    const [migrated] = withoutBrushRows([brushEvent({ pointIds: [4], count: 1, combine: 'remove' })])

    expect(migrated.payload).toEqual({ count: 1, combine: 'remove' })
  })

  it('leaves other events untouched', () => {
    const other: ActivityEvent = {
      id: 'e2',
      timestamp: 2,
      type: 'axis_change',
      payload: { axis: 'x', column: 'v0' },
    }

    expect(withoutBrushRows([other])).toEqual([other])
  })

  it('shrinks a large saved log', () => {
    const rows = Array.from({ length: 100000 }, (_, index) => index)
    const before = JSON.stringify([brushEvent({ pointIds: rows, count: rows.length })])
    const after = JSON.stringify(withoutBrushRows([brushEvent({ pointIds: rows, count: rows.length })]))

    expect(before.length).toBeGreaterThan(500000)
    expect(after.length).toBeLessThan(100)
  })
})
