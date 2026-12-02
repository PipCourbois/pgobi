import { describe, expect, it } from 'vitest'
import { DEFAULT_FILL } from '../embeddingBrush'
import { packPoints, type PointBuffers } from '../webgl/pointBuffers'
import { readPositions, tourVisuals, writePositions, TOUR_POINT_OPACITY } from './tourWebgl'

const emptyStyle = { brushedIds: [] }

describe('tourVisuals', () => {
  it('gives unbrushed points their encoded colour and the faded tour opacity', () => {
    const visuals = tourVisuals(2, { ...emptyStyle, colours: ['#ff0000', '#00ff00'] })

    expect(visuals[0].colour).toBe('#ff0000')
    expect(visuals[1].colour).toBe('#00ff00')
    expect(visuals[0].opacity).toBe(TOUR_POINT_OPACITY)
  })

  it('falls back to the default colour and radius when no encoding is set', () => {
    const [visual] = tourVisuals(1, emptyStyle)

    expect(visual.colour).toBe(DEFAULT_FILL)
    expect(visual.radius).toBe(3)
    expect(visual.shape).toBe('circle')
    expect(visual.filled).toBe(true)
  })

  it('gives a brushed point full opacity and its brush style', () => {
    const brushStyles = new Map([[1, { colour: '#abcdef', shape: 'square' as const, filled: false }]])
    const [, brushed] = tourVisuals(2, { brushedIds: [1], brushStyles, colours: ['#111111', '#222222'] })

    expect(brushed.colour).toBe('#abcdef')
    expect(brushed.shape).toBe('square')
    expect(brushed.filled).toBe(false)
    expect(brushed.opacity).toBe(1)
  })
})

describe('readPositions and writePositions', () => {
  const buffersFor = (count: number): PointBuffers =>
    packPoints(
      Array.from({ length: count }, () => ({
        x: 0,
        y: 0,
        visual: { colour: '#000000', radius: 3, shape: 'circle' as const, filled: true, opacity: 1 },
      }))
    )

  it('writes each projected point through the scale and reads it back in row order', () => {
    const buffers = buffersFor(2)
    writePositions(buffers, [[1, 2], [-1, 0]], (value) => value * 10 + 5)

    expect(readPositions(buffers)).toEqual([
      [15, 25],
      [-5, 5],
    ])
  })

  it('reads no positions when there are no points', () => {
    expect(readPositions(buffersFor(0))).toEqual([])
  })
})
