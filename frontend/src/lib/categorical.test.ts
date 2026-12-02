import { describe, it, expect } from 'vitest'
import {
  categoriesOf,
  categoryCounts,
  categoryPosition,
  axisCategories,
  axisValue,
  crossCounts,
  jitterOf,
  pickCategoricalColumn,
} from './categorical'

describe('categoriesOf', () => {
  it('lists the distinct present values in sorted order', () => {
    expect(categoriesOf(['b', 'a', null, 'b'])).toEqual(['a', 'b'])
  })
})

describe('categoryCounts', () => {
  it('counts each category in category order, skipping missing values', () => {
    expect(categoryCounts(['b', 'a', null, 'b'], ['a', 'b'])).toEqual([1, 2])
  })

  it('counts a category that is not listed as zero', () => {
    expect(categoryCounts(['a'], ['a', 'c'])).toEqual([1, 0])
  })
})

describe('crossCounts', () => {
  it('counts rows for each pair of categories and skips rows missing either value', () => {
    const a = ['x', 'x', 'y', null]
    const b = ['p', 'q', 'p', 'p']
    expect(crossCounts(a, b, ['x', 'y'], ['p', 'q'])).toEqual([
      [1, 1],
      [1, 0],
    ])
  })
})

describe('categoryPosition', () => {
  it('gives the index of a category, or null when it is unknown or missing', () => {
    expect(categoryPosition('b', ['a', 'b'])).toBe(1)
    expect(categoryPosition('z', ['a', 'b'])).toBeNull()
    expect(categoryPosition(null, ['a', 'b'])).toBeNull()
  })
})

describe('jitterOf', () => {
  it('gives the same offset every time for the same row', () => {
    expect(jitterOf(5, 0.3)).toBe(jitterOf(5, 0.3))
  })

  it('keeps every offset within the amount', () => {
    for (let row = 0; row < 200; row++) {
      const offset = jitterOf(row, 0.3)
      expect(Math.abs(offset)).toBeLessThanOrEqual(0.3)
    }
  })

  it('spreads neighbouring rows to different offsets', () => {
    expect(jitterOf(1, 0.3)).not.toBe(jitterOf(2, 0.3))
  })
})

describe('pickCategoricalColumn', () => {
  it('keeps a stored column that still exists', () => {
    expect(pickCategoricalColumn('species', ['species', 'region'])).toBe('species')
  })

  it('falls back to the first available column when the stored one is gone or missing', () => {
    expect(pickCategoricalColumn('removed', ['species', 'region'])).toBe('species')
    expect(pickCategoricalColumn(undefined, ['species'])).toBe('species')
  })

  it('gives null when there are no text columns', () => {
    expect(pickCategoricalColumn(undefined, [])).toBeNull()
  })
})

describe('axisCategories and axisValue', () => {
  const dtypes = { size: 'float64', species: 'object' }
  const rows = [
    { size: 1, species: 'b' },
    { size: 2, species: 'a' },
    { size: 3, species: null },
  ]

  it('gives categories only for text columns', () => {
    expect(axisCategories('species', dtypes, rows)).toEqual(['a', 'b'])
    expect(axisCategories('size', dtypes, rows)).toBeUndefined()
    expect(axisCategories('derived', dtypes, rows)).toBeUndefined()
  })

  it('places a text value at its category, within the jitter, and leaves missing values out', () => {
    const categories = ['a', 'b']
    const value = axisValue('b', categories, 0) as number
    expect(Math.abs(value - 1)).toBeLessThanOrEqual(0.3)
    expect(axisValue(null, categories, 2)).toBeNull()
  })

  it('returns numbers unchanged for numeric axes', () => {
    expect(axisValue(4.5, undefined, 0)).toBe(4.5)
    expect(axisValue(undefined, undefined, 0)).toBe(0)
  })
})
