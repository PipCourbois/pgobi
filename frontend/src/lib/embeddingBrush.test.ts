import { describe, it, expect } from 'vitest'
import * as d3 from 'd3'
import { indicesInBox, highlightPoints, attachEmbeddingBrush, BRUSHED_FILL, DEFAULT_FILL } from './embeddingBrush'

const SVG_NS = 'http://www.w3.org/2000/svg'

function makeSvgWithCircles(positions: [number, number][]): { svg: SVGSVGElement; circles: d3.Selection<SVGCircleElement, number, SVGSVGElement, unknown> } {
  const svg = document.createElementNS(SVG_NS, 'svg') as SVGSVGElement
  const circles = d3
    .select(svg)
    .selectAll<SVGCircleElement, number>('circle')
    .data(positions.map((_, i) => i))
    .join('circle')
    .attr('cx', (_, i) => positions[i][0])
    .attr('cy', (_, i) => positions[i][1])
    .attr('r', 3)
  return { svg, circles }
}

describe('indicesInBox', () => {
  it('returns the indices of positions inside the box, edges included', () => {
    const positions: [number, number][] = [
      [10, 10],
      [50, 50],
      [200, 200],
    ]

    expect(indicesInBox(positions, [[0, 0], [50, 50]])).toEqual([0, 1])
  })

  it('returns nothing when no position is inside the box', () => {
    expect(indicesInBox([[10, 10]], [[100, 100], [200, 200]])).toEqual([])
  })
})

describe('highlightPoints', () => {
  it('colours brushed points differently from the rest', () => {
    const { circles } = makeSvgWithCircles([
      [0, 0],
      [1, 1],
      [2, 2],
    ])

    highlightPoints(circles, [1])

    const fills = circles.nodes().map((node) => node.getAttribute('fill'))
    expect(fills).toEqual([DEFAULT_FILL, BRUSHED_FILL, DEFAULT_FILL])
  })
})

describe('attachEmbeddingBrush', () => {
  it('adds a brush layer to the plot', () => {
    const { svg, circles } = makeSvgWithCircles([[10, 10]])

    attachEmbeddingBrush(svg, circles, [480, 480], () => {})

    expect(svg.querySelector('.brush')).not.toBeNull()
  })
})
