import { describe, it, expect } from 'vitest'
import { nextViewName, parseSavedViews, viewMatches, type SavedView } from './savedViews'

const view: SavedView = {
  name: 'View 1',
  dimensions: ['a', 'b', 'c'],
  frame: [
    [1, 0, 0],
    [0, 1, 0],
  ],
  index: 'holes',
  score: 0.42,
}

describe('parseSavedViews', () => {
  it('keeps well-formed views', () => {
    expect(parseSavedViews([view])).toEqual([view])
  })

  it('drops malformed entries instead of showing them', () => {
    const broken = [{ name: 'x' }, 'nope', { ...view, frame: [[1, 'a']] }, { ...view, index: 'unknown' }]

    expect(parseSavedViews([view, ...broken])).toEqual([view])
  })

  it('returns no views when the setting is missing', () => {
    expect(parseSavedViews(undefined)).toEqual([])
  })
})

describe('nextViewName', () => {
  it('numbers the next view after the highest one that exists', () => {
    expect(nextViewName([])).toBe('View 1')
    expect(nextViewName([{ ...view, name: 'View 1' }, { ...view, name: 'View 2' }])).toBe('View 3')
  })

  it('does not reuse a name after an earlier view is deleted', () => {
    expect(nextViewName([{ ...view, name: 'View 2' }])).toBe('View 3')
  })
})

describe('viewMatches', () => {
  it('matches the same columns in the same order', () => {
    expect(viewMatches(view, ['a', 'b', 'c'])).toBe(true)
  })

  it('does not match when a column is missing, added or reordered', () => {
    expect(viewMatches(view, ['a', 'b'])).toBe(false)
    expect(viewMatches(view, ['a', 'b', 'c', 'd'])).toBe(false)
    expect(viewMatches(view, ['b', 'a', 'c'])).toBe(false)
  })
})
