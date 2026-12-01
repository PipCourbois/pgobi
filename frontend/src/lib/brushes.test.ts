import { describe, it, expect } from 'vitest'
import { addBrush, resetBrushes, removeRows, styleForRow, brushedRows, brushStylesByRow, DEFAULT_BRUSH_STYLE } from './brushes'

const BLUE_STYLE = { colour: '#0000ff', shape: 'square' as const, filled: false }

describe('addBrush', () => {
  it('adds a brush with its rows and style, after the existing brushes', () => {
    const brushes = addBrush([], [1, 2], BLUE_STYLE)

    expect(brushes).toHaveLength(1)
    expect(brushes[0].rows).toEqual([1, 2])
    expect(brushes[0].style).toEqual(BLUE_STYLE)
  })

  it('does not change the brushes it was given', () => {
    const start = addBrush([], [1], BLUE_STYLE)

    addBrush(start, [2], BLUE_STYLE)

    expect(start).toHaveLength(1)
  })
})

describe('styleForRow', () => {
  it('returns the style of the brush that holds the row', () => {
    const brushes = addBrush([], [4, 5], BLUE_STYLE)

    expect(styleForRow(brushes, 4)).toEqual(BLUE_STYLE)
  })

  it('uses the most recent brush where brushes overlap', () => {
    const red = { colour: '#ff0000', shape: 'circle' as const, filled: true }
    const brushes = addBrush(addBrush([], [1, 2], BLUE_STYLE), [2, 3], red)

    expect(styleForRow(brushes, 2)).toEqual(red)
    expect(styleForRow(brushes, 1)).toEqual(BLUE_STYLE)
  })

  it('returns null for a row no brush holds', () => {
    const brushes = addBrush([], [1], BLUE_STYLE)

    expect(styleForRow(brushes, 9)).toBeNull()
  })
})

describe('brushedRows', () => {
  it('lists each brushed row once, across all brushes', () => {
    const brushes = addBrush(addBrush([], [1, 2], BLUE_STYLE), [2, 3], BLUE_STYLE)

    expect(brushedRows(brushes).sort((a, b) => a - b)).toEqual([1, 2, 3])
  })
})

describe('resetBrushes', () => {
  it('removes every brush', () => {
    expect(resetBrushes()).toEqual([])
  })
})

describe('brushStylesByRow', () => {
  it('maps each brushed row to the style of its most recent brush', () => {
    const red = { colour: '#ff0000', shape: 'circle' as const, filled: true }
    const brushes = addBrush(addBrush([], [1, 2], BLUE_STYLE), [2], red)

    const byRow = brushStylesByRow(brushes)

    expect(byRow.get(1)).toEqual(BLUE_STYLE)
    expect(byRow.get(2)).toEqual(red)
    expect(byRow.has(9)).toBe(false)
  })
})

describe('DEFAULT_BRUSH_STYLE', () => {
  it('is orange, filled, circle', () => {
    expect(DEFAULT_BRUSH_STYLE).toEqual({ colour: '#f59e0b', shape: 'circle', filled: true })
  })
})

describe('removeRows', () => {
  it('takes the rows out of every brush and drops brushes left empty', () => {
    const style = DEFAULT_BRUSH_STYLE
    const brushes = [
      { id: 'a', rows: [1, 2, 3], style },
      { id: 'b', rows: [2], style },
    ]

    const result = removeRows(brushes, [2, 3])

    expect(result.map((brush) => brush.rows)).toEqual([[1]])
  })
})
