import { describe, it, expect } from 'vitest'
import { correlationColour, correlationCsv, correlationMatrix, meetsThreshold, orderByStrength } from './correlationMatrix'

describe('meetsThreshold', () => {
  it('compares absolute values, so strong negative correlations count', () => {
    expect(meetsThreshold(-0.8, 0.5)).toBe(true)
    expect(meetsThreshold(0.3, 0.5)).toBe(false)
    expect(meetsThreshold(0.5, 0.5)).toBe(true)
  })

  it('never passes a missing correlation', () => {
    expect(meetsThreshold(Number.NaN, 0)).toBe(false)
  })
})

describe('correlationMatrix', () => {
  it('has 1 on the diagonal and is symmetric', () => {
    const matrix = correlationMatrix([
      [1, 2, 3, 4],
      [2, 4, 6, 8],
      [4, 3, 2, 1],
    ])

    expect(matrix[0][0]).toBe(1)
    expect(matrix[0][1]).toBeCloseTo(1, 9)
    expect(matrix[0][2]).toBeCloseTo(-1, 9)
    expect(matrix[1][2]).toBeCloseTo(matrix[2][1], 9)
  })
})

describe('orderByStrength', () => {
  it('puts the column with the strongest absolute correlation first', () => {
    const matrix = [
      [1, 0.1, 0.2],
      [0.1, 1, -0.95],
      [0.2, -0.95, 1],
    ]

    expect(orderByStrength(matrix)[0]).toBe(1)
    expect(orderByStrength(matrix)).toHaveLength(3)
  })
})

describe('correlationColour', () => {
  it('is white at zero, red when positive and blue when negative', () => {
    expect(correlationColour(0)).toBe('rgb(255,255,255)')
    expect(correlationColour(1)).toBe('rgb(255,0,0)')
    expect(correlationColour(-1)).toBe('rgb(0,0,255)')
  })
})

describe('correlationCsv', () => {
  it('writes a header row and one row per column', () => {
    const csv = correlationCsv(['a', 'b'], [
      [1, 0.5],
      [0.5, 1],
    ])

    expect(csv.split('\n')).toEqual(['column,a,b', 'a,1.0000,0.5000', 'b,0.5000,1.0000'])
  })
})
