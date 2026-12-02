import { describe, it, expect } from 'vitest'
import { mosaicRects } from './mosaic'

describe('mosaicRects', () => {
  it('makes each column as wide as its share of the rows, stacked by the second category', () => {
    // Column 0 holds 1 + 1 rows, column 1 holds 2 rows; the grand total is 4
    const rects = mosaicRects(
      [
        [1, 1],
        [2, 0],
      ],
      100,
      80
    )

    const first = rects.find((rect) => rect.column === 0 && rect.row === 0)
    const second = rects.find((rect) => rect.column === 0 && rect.row === 1)
    const other = rects.find((rect) => rect.column === 1 && rect.row === 0)
    expect(first).toMatchObject({ x: 0, width: 50, y: 0, height: 40 })
    expect(second).toMatchObject({ x: 0, width: 50, y: 40, height: 40 })
    expect(other).toMatchObject({ x: 50, width: 50, height: 80 })
  })

  it('leaves out empty cells', () => {
    const rects = mosaicRects([[0, 0]], 100, 80)
    expect(rects).toEqual([])
  })
})
