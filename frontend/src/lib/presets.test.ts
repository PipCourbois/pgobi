import { describe, it, expect } from 'vitest'
import { presetsUpTo, clampToPresets } from './presets'

describe('presetsUpTo', () => {
  it('keeps only presets that do not exceed the cap', () => {
    expect(presetsUpTo([5, 10, 15, 30, 50], 20)).toEqual([5, 10, 15])
  })

  it('falls back to the cap itself when no preset fits', () => {
    expect(presetsUpTo([5, 10, 15], 3)).toEqual([3])
  })
})

describe('clampToPresets', () => {
  it('keeps a requested value that is on the list', () => {
    expect(clampToPresets(15, [5, 10, 15])).toBe(15)
  })

  it('uses the largest allowed preset when the request is too big', () => {
    expect(clampToPresets(30, [5, 10, 15])).toBe(15)
  })
})
