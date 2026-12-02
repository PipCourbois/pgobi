import { describe, it, expect } from 'vitest'
import { packPoints, resolveVisual, rgbaOf, usesWebgl, WEBGL_POINT_THRESHOLD, type VisualContext } from './pointBuffers'
import type { DataPoint } from '../../types/visualization'

const context = (overrides: Partial<VisualContext> = {}): VisualContext => ({
  brushedIds: new Set<number>(),
  brushStyles: new Map(),
  pointOpacity: 0.7,
  colourOf: () => '#3b82f6',
  radiusOf: () => 4,
  ...overrides,
})

describe('usesWebgl', () => {
  it('keeps SVG at the threshold and switches to WebGL above it', () => {
    expect(usesWebgl(WEBGL_POINT_THRESHOLD)).toBe(false)
    expect(usesWebgl(WEBGL_POINT_THRESHOLD + 1)).toBe(true)
  })
})

describe('resolveVisual', () => {
  it('keeps the column styling for an unbrushed point', () => {
    const point: DataPoint = { index: 1, x: 0, y: 0, glyph: 'square', filled: false }
    const visual = resolveVisual(point, context())
    expect(visual).toEqual({ colour: '#3b82f6', radius: 4, shape: 'square', filled: false, opacity: 0.7 })
  })

  it('uses the brush style and full opacity for a brushed point', () => {
    const point: DataPoint = { index: 2, x: 0, y: 0, glyph: 'square', filled: false }
    const visual = resolveVisual(
      point,
      context({
        brushedIds: new Set([2]),
        brushStyles: new Map([[2, { colour: '#ef4444', shape: 'triangle', filled: true }]]),
      })
    )
    expect(visual).toEqual({ colour: '#ef4444', radius: 4, shape: 'triangle', filled: true, opacity: 1 })
  })

  it('falls back to the default brush style when a brushed point has none', () => {
    const point: DataPoint = { index: 3, x: 0, y: 0 }
    const visual = resolveVisual(point, context({ brushedIds: new Set([3]) }))
    expect(visual.colour).toBe('#f59e0b')
    expect(visual.opacity).toBe(1)
  })
})

describe('rgbaOf', () => {
  it('converts a hex colour to RGBA in 0–1 with the given opacity', () => {
    expect(rgbaOf('#ff8000', 0.5)).toEqual([1, 128 / 255, 0, 0.5])
  })

  it('falls back to opaque black for a colour it cannot read', () => {
    expect(rgbaOf('not-a-colour', 0.8)).toEqual([0, 0, 0, 0.8])
  })
})

describe('packPoints', () => {
  it('packs positions, colours, sizes, shapes and fill into typed arrays', () => {
    const buffers = packPoints([
      { x: 10, y: 20, visual: { colour: '#000000', radius: 4, shape: 'circle', filled: true, opacity: 1 } },
      { x: 30, y: 40, visual: { colour: '#ffffff', radius: 8, shape: 'diamond', filled: false, opacity: 0.5 } },
    ])

    expect(buffers.count).toBe(2)
    expect(Array.from(buffers.positions)).toEqual([10, 20, 30, 40])
    expect(Array.from(buffers.colours)).toEqual([0, 0, 0, 1, 1, 1, 1, 0.5])
    expect(Array.from(buffers.radii)).toEqual([4, 8])
    expect(Array.from(buffers.shapes)).toEqual([0, 3])
    expect(Array.from(buffers.filled)).toEqual([1, 0])
  })

  it('returns empty buffers for no points', () => {
    const buffers = packPoints([])
    expect(buffers.count).toBe(0)
    expect(buffers.positions.length).toBe(0)
  })
})
