import { describe, it, expect } from 'vitest'
import { panelAxes, panelDimensions } from './panelSettings'

const COLUMNS = ['a', 'b', 'c']

describe('panelAxes', () => {
  it('uses the fallback axes when the panel has no settings', () => {
    const axes = panelAxes({}, { xAxis: 'a', yAxis: 'b' }, COLUMNS)

    expect(axes).toEqual({ xAxis: 'a', yAxis: 'b' })
  })

  it('uses the panel own axes when they are stored', () => {
    const axes = panelAxes({ xAxis: 'c', yAxis: 'a' }, { xAxis: 'a', yAxis: 'b' }, COLUMNS)

    expect(axes).toEqual({ xAxis: 'c', yAxis: 'a' })
  })

  it('falls back for a stored axis that is no longer a column', () => {
    const axes = panelAxes({ xAxis: 'gone', yAxis: 'c' }, { xAxis: 'a', yAxis: 'b' }, COLUMNS)

    expect(axes).toEqual({ xAxis: 'a', yAxis: 'c' })
  })

  it('ignores a stored axis that is not a string', () => {
    const axes = panelAxes({ xAxis: 42 }, { xAxis: 'a', yAxis: 'b' }, COLUMNS)

    expect(axes.xAxis).toBe('a')
  })

  it('returns null axes when neither the panel nor the fallback has one', () => {
    const axes = panelAxes({}, { xAxis: null, yAxis: null }, COLUMNS)

    expect(axes).toEqual({ xAxis: null, yAxis: null })
  })
})

describe('panelDimensions', () => {
  it('uses the fallback when no dimensions are stored', () => {
    expect(panelDimensions({}, COLUMNS, COLUMNS)).toEqual(COLUMNS)
  })

  it('uses the stored dimensions in their stored order', () => {
    expect(panelDimensions({ dimensions: ['c', 'a'] }, COLUMNS, COLUMNS)).toEqual(['c', 'a'])
  })

  it('drops stored columns that no longer exist', () => {
    expect(panelDimensions({ dimensions: ['a', 'gone', 'b'] }, COLUMNS, COLUMNS)).toEqual(['a', 'b'])
  })

  it('keeps an empty selection when the user cleared every dimension', () => {
    expect(panelDimensions({ dimensions: [] }, COLUMNS, COLUMNS)).toEqual([])
  })

  it('falls back when the stored value is not a list', () => {
    expect(panelDimensions({ dimensions: 'a' }, COLUMNS, COLUMNS)).toEqual(COLUMNS)
  })
})
