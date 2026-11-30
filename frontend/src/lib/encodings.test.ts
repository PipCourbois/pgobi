import { describe, it, expect } from 'vitest'
import { defaultEncodings, updateEncodings, GLYPHS } from './encodings'

describe('defaultEncodings', () => {
  it('starts with no colour or size column, round dots, and filled glyphs', () => {
    expect(defaultEncodings()).toEqual({
      colorBy: null,
      sizeBy: null,
      glyph: 'circle',
      glyphBy: null,
      filled: true,
      filledBy: null,
    })
  })
})

describe('updateEncodings', () => {
  it('changes only the encodings given', () => {
    const updated = updateEncodings(defaultEncodings(), { colorBy: 'species' })

    expect(updated.colorBy).toBe('species')
    expect(updated.sizeBy).toBeNull()
    expect(updated.glyph).toBe('circle')
  })

  it('does not change the encodings it was given', () => {
    const start = defaultEncodings()

    updateEncodings(start, { sizeBy: 'rainfall' })

    expect(start.sizeBy).toBeNull()
  })
})

describe('GLYPHS', () => {
  it('offers the shapes the user can choose from', () => {
    expect(GLYPHS).toEqual(['circle', 'square', 'triangle', 'diamond'])
  })
})
