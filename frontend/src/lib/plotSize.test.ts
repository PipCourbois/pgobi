import { describe, expect, it } from 'vitest'
import {
  fitPlotSize,
  matrixCellSize,
  MAX_MATRIX_CELL,
  MIN_MATRIX_CELL,
  MIN_PLOT_HEIGHT,
  MIN_PLOT_WIDTH,
  MIN_SPLOM_CELL,
  pcaChartSize,
  splomCellSize,
} from './plotSize'

describe('fitPlotSize', () => {
  it('fills the room inside the 1px frame, in whole pixels', () => {
    expect(fitPlotSize({ width: 600.6, height: 400.4 })).toEqual({ width: 598, height: 398 })
  })

  it('keeps the minimum size in a small panel, which then scrolls', () => {
    expect(fitPlotSize({ width: 100, height: 50 })).toEqual({ width: MIN_PLOT_WIDTH, height: MIN_PLOT_HEIGHT })
  })

  it('keeps the height a plot needs for its rows, so the panel scrolls rather than squashing them', () => {
    expect(fitPlotSize({ width: 600, height: 200 }, { minHeight: 400 })).toEqual({ width: 598, height: 400 })
  })

  it('draws square plots at the smaller side', () => {
    expect(fitPlotSize({ width: 600, height: 400 }, { square: true })).toEqual({ width: 398, height: 398 })
  })
})

describe('splomCellSize', () => {
  it('divides the square between the columns, inside the padding', () => {
    expect(splomCellSize(440, 4, 20)).toBe(100)
  })

  it('never goes below the readable minimum', () => {
    expect(splomCellSize(300, 10, 20)).toBe(MIN_SPLOM_CELL)
  })
})

describe('matrixCellSize', () => {
  it('shares the width after the labels between the columns, within the clickable range', () => {
    expect(matrixCellSize(510, 8, 110)).toBe(50)
    expect(matrixCellSize(300, 12, 110)).toBe(MIN_MATRIX_CELL)
    expect(matrixCellSize(1200, 3, 110)).toBe(MAX_MATRIX_CELL)
  })
})

describe('pcaChartSize', () => {
  it('puts the two charts side by side in a wide panel and stacks them in a narrow one', () => {
    expect(pcaChartSize(1000, 32).width).toBe(484)
    expect(pcaChartSize(567, 32)).toEqual({ width: 567, height: 390 })
  })
})
