import { describe, it, expect } from 'vitest'
import { categoricalColors, sizeRadii, NO_VALUE_COLOR } from './pointStyle'

describe('categoricalColors', () => {
  it('gives the same colour to rows with the same category', () => {
    const colors = categoricalColors(['setosa', 'virginica', 'setosa'])

    expect(colors[0]).toBe(colors[2])
    expect(colors[0]).not.toBe(colors[1])
  })

  it('uses the default colour for rows with no value', () => {
    const colors = categoricalColors(['a', null, 'b'])

    expect(colors[1]).toBe(NO_VALUE_COLOR)
  })
})

describe('sizeRadii', () => {
  it('maps the smallest value to the minimum radius and the largest to the maximum', () => {
    const radii = sizeRadii([10, 20, 30], 2, 6)

    expect(radii[0]).toBeCloseTo(2, 9)
    expect(radii[2]).toBeCloseTo(6, 9)
    expect(radii[1]).toBeCloseTo(4, 9)
  })

  it('uses the middle radius when every value is the same', () => {
    const radii = sizeRadii([5, 5], 2, 6)

    expect(radii).toEqual([4, 4])
  })
})
