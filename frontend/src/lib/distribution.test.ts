import { describe, it, expect } from 'vitest'
import { histogramBins, histogramSettingsOf, DEFAULT_BIN_COUNT, MAX_BIN_COUNT } from './distribution'

describe('histogramSettingsOf', () => {
  const columns = ['a', 'b']

  it('uses the stored column and bin count', () => {
    expect(histogramSettingsOf({ column: 'b', bins: 12 }, columns)).toEqual({ column: 'b', bins: 12 })
  })

  it('falls back to the first numeric column and the default bin count', () => {
    expect(histogramSettingsOf({}, columns)).toEqual({ column: 'a', bins: DEFAULT_BIN_COUNT })
    expect(histogramSettingsOf({ column: 'gone' }, columns).column).toBe('a')
  })

  it('keeps the bin count within its limits', () => {
    expect(histogramSettingsOf({ bins: 500 }, columns).bins).toBe(MAX_BIN_COUNT)
    expect(histogramSettingsOf({ bins: 0 }, columns).bins).toBe(3)
  })
})

describe('histogramBins', () => {
  it('splits values into equal-width bins and records their rows', () => {
    const bins = histogramBins([0, 1, 2, 3, 4, 5], 2)

    expect(bins).toHaveLength(2)
    expect(bins[0].x0).toBe(0)
    expect(bins[0].x1).toBe(2.5)
    expect(bins[0].rows).toEqual([0, 1, 2])
    expect(bins[1].rows).toEqual([3, 4, 5])
  })

  it('puts the maximum value in the last bin', () => {
    const bins = histogramBins([0, 10], 5)

    expect(bins[4].rows).toEqual([1])
  })

  it('skips missing values', () => {
    const bins = histogramBins([1, Number.NaN, 3], 2)

    expect(bins.flatMap((bin) => bin.rows).sort()).toEqual([0, 2])
  })

  it('gives one bin when every value is the same', () => {
    const bins = histogramBins([4, 4, 4], 3)

    expect(bins.map((bin) => bin.rows.length)).toEqual([3, 0, 0])
  })

  it('returns nothing for no values or no bins', () => {
    expect(histogramBins([], 5)).toEqual([])
    expect(histogramBins([1, 2], 0)).toEqual([])
  })
})
