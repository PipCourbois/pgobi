import { describe, it, expect } from 'vitest'
import { glyphsForRows, filledForRows, markerPath, placeMarker, markerPosition } from './glyph'

describe('glyphsForRows', () => {
  it('uses the one chosen shape when no column picks the shape', () => {
    expect(glyphsForRows(3, 'square', null)).toEqual(['square', 'square', 'square'])
  })

  it('gives each category its own shape when a column picks the shape', () => {
    const shapes = glyphsForRows(4, 'circle', ['a', 'b', 'a', 'b'])

    expect(shapes[0]).toBe(shapes[2])
    expect(shapes[0]).not.toBe(shapes[1])
  })
})

describe('filledForRows', () => {
  it('uses the chosen fill when no column decides it', () => {
    expect(filledForRows([1, 2], false, null)).toEqual([false, false])
  })

  it('fills rows above the median of a numeric column', () => {
    const filled = filledForRows([1, 2, 3, 4], true, [1, 2, 3, 4])

    expect(filled).toEqual([false, false, true, true])
  })

  it('alternates filled and hollow across categories', () => {
    const filled = filledForRows([0, 0, 0, 0], true, ['a', 'b', 'c', 'a'])

    expect(filled[0]).toBe(filled[3])
    expect(filled[0]).not.toBe(filled[1])
  })
})

describe('markerPath', () => {
  it('returns SVG path data for each shape', () => {
    for (const shape of ['circle', 'square', 'triangle', 'diamond'] as const) {
      expect(markerPath(shape, 4)).toMatch(/^M/)
    }
  })
})

describe('placeMarker and markerPosition', () => {
  it('remembers where a marker was placed', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    svg.appendChild(path)

    placeMarker(path, 12.5, 40)

    expect(markerPosition(path)).toEqual([12.5, 40])
  })
})
