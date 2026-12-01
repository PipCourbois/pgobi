import { describe, it, expect } from 'vitest'
import { multipleShapeOf, MULTIPLE_COLUMNS_PER_ROW, DEFAULT_MULTIPLE_COLUMNS, MAX_MULTIPLE_COLUMNS } from './smallMultiples'

describe('multipleShapeOf', () => {
  it('draws histograms unless the panel asks for density', () => {
    expect(multipleShapeOf({})).toBe('histogram')
    expect(multipleShapeOf({ shape: 'density' })).toBe('density')
    expect(multipleShapeOf({ shape: 'something else' })).toBe('histogram')
  })
})

describe('grid limits', () => {
  it('lays out three across, starts at twelve and shows at most twenty-four', () => {
    expect(MULTIPLE_COLUMNS_PER_ROW).toBe(3)
    expect(DEFAULT_MULTIPLE_COLUMNS).toBe(12)
    expect(MAX_MULTIPLE_COLUMNS).toBe(24)
  })
})
