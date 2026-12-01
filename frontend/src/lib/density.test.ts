import { describe, it, expect } from 'vitest'
import {
  DEFAULT_BANDWIDTH_FACTOR,
  MAX_BANDWIDTH_FACTOR,
  densitySettingsOf,
  kernelDensity,
  silvermanBandwidth,
} from './density'

/** Trapezoidal area under the curve */
function area(points: { x: number; density: number }[]): number {
  let total = 0
  for (let i = 1; i < points.length; i++) {
    total += ((points[i].density + points[i - 1].density) / 2) * (points[i].x - points[i - 1].x)
  }
  return total
}

const sample = Array.from({ length: 200 }, (_, i) => Math.sin(i * 0.7) * 2 + (i % 7))

describe('silvermanBandwidth', () => {
  it('is positive for varied data', () => {
    expect(silvermanBandwidth(sample)).toBeGreaterThan(0)
  })

  it('falls back to 1 for constant data', () => {
    expect(silvermanBandwidth([3, 3, 3])).toBe(1)
  })
})

describe('kernelDensity', () => {
  it('encloses about one unit of area', () => {
    const curve = kernelDensity(sample, silvermanBandwidth(sample))

    expect(area(curve)).toBeGreaterThan(0.97)
    expect(area(curve)).toBeLessThan(1.03)
  })

  it('smooths out with a larger bandwidth', () => {
    const narrow = Math.max(...kernelDensity(sample, 0.2).map((p) => p.density))
    const wide = Math.max(...kernelDensity(sample, 2).map((p) => p.density))

    expect(wide).toBeLessThan(narrow)
  })

  it('returns nothing for no finite values or a zero bandwidth', () => {
    expect(kernelDensity([Number.NaN], 1)).toEqual([])
    expect(kernelDensity(sample, 0)).toEqual([])
  })
})

describe('densitySettingsOf', () => {
  const columns = ['a', 'b']

  it('uses the stored column and bandwidth factor', () => {
    expect(densitySettingsOf({ column: 'b', bandwidthFactor: 2 }, columns)).toEqual({ column: 'b', bandwidthFactor: 2 })
  })

  it('falls back to the first column and the default factor', () => {
    expect(densitySettingsOf({}, columns)).toEqual({ column: 'a', bandwidthFactor: DEFAULT_BANDWIDTH_FACTOR })
  })

  it('keeps the factor within its limits', () => {
    expect(densitySettingsOf({ bandwidthFactor: 50 }, columns).bandwidthFactor).toBe(MAX_BANDWIDTH_FACTOR)
  })
})
