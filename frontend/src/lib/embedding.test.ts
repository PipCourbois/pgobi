import { describe, it, expect } from 'vitest'
import { markerPosition } from './glyph'
import { drawEmbedding } from './embedding'

const SVG_NS = 'http://www.w3.org/2000/svg'

function makeSvg(): SVGSVGElement {
  return document.createElementNS(SVG_NS, 'svg') as SVGSVGElement
}

describe('drawEmbedding', () => {
  it('draws one circle per embedded point', () => {
    const svg = makeSvg()

    drawEmbedding(svg, [
      [0, 0],
      [1, 2],
      [-3, 4],
    ])

    expect(svg.querySelectorAll('path')).toHaveLength(3)
  })

  it('replaces the previous drawing instead of adding to it', () => {
    const svg = makeSvg()

    drawEmbedding(svg, [[0, 0], [1, 1]])
    drawEmbedding(svg, [[2, 2]])

    expect(svg.querySelectorAll('path')).toHaveLength(1)
  })

  it('places points inside the drawing area', () => {
    const svg = makeSvg()

    drawEmbedding(svg, [
      [-10, -10],
      [10, 10],
    ], 480)

    for (const marker of Array.from(svg.querySelectorAll('path'))) {
      const [cx, cy] = markerPosition(marker)
      expect(cx).toBeGreaterThanOrEqual(0)
      expect(cx).toBeLessThanOrEqual(480)
      expect(cy).toBeGreaterThanOrEqual(0)
      expect(cy).toBeLessThanOrEqual(480)
    }
  })
})
