import { describe, it, expect } from 'vitest'
import * as d3 from 'd3'
import { indicesInBox, highlightPoints, attachEmbeddingBrush, BRUSHED_FILL, DEFAULT_FILL } from './embeddingBrush'
import { markerPath, placeMarker } from './glyph'

const SVG_NS = 'http://www.w3.org/2000/svg'

type Markers = d3.Selection<SVGPathElement, number, SVGSVGElement, unknown>

/** An SVG with one marker per position, placed where each position says */
function makeSvgWithMarkers(positions: [number, number][]): { svg: SVGSVGElement; markers: Markers } {
  const svg = document.createElementNS(SVG_NS, 'svg') as SVGSVGElement
  const markers = d3
    .select(svg)
    .selectAll<SVGPathElement, number>('path')
    .data(positions.map((_, i) => i))
    .join('path')
  markers.each(function (_, i) {
    placeMarker(this, positions[i][0], positions[i][1])
  })
  return { svg, markers }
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
  it('colours brushed points amber and the rest the default colour', () => {
    const { markers } = makeSvgWithMarkers([[0, 0], [1, 1], [2, 2]])

    highlightPoints(markers, [1])

    const fills = markers.nodes().map((node) => node.getAttribute('fill'))
    expect(fills).toEqual([DEFAULT_FILL, BRUSHED_FILL, DEFAULT_FILL])
  })

  it('keeps each unbrushed point its own colour', () => {
    const { markers } = makeSvgWithMarkers([[0, 0], [1, 1], [2, 2]])

    highlightPoints(markers, [2], { colors: ['#ff0000', '#00ff00', '#0000ff'] })

    const fills = markers.nodes().map((node) => node.getAttribute('fill'))
    expect(fills).toEqual(['#ff0000', '#00ff00', BRUSHED_FILL])
  })

  it('draws each point at its own size', () => {
    const { markers } = makeSvgWithMarkers([[0, 0], [1, 1]])

    highlightPoints(markers, [], { radii: [2, 5] })

    const shapes = markers.nodes().map((node) => node.getAttribute('d'))
    expect(shapes).toEqual([markerPath('circle', 2), markerPath('circle', 5)])
  })

  it('draws each point with its own shape', () => {
    const { markers } = makeSvgWithMarkers([[0, 0], [1, 1]])

    highlightPoints(markers, [], { radii: [3, 3], glyphs: ['square', 'triangle'] })

    const shapes = markers.nodes().map((node) => node.getAttribute('d'))
    expect(shapes).toEqual([markerPath('square', 3), markerPath('triangle', 3)])
  })

  it('draws hollow points as an outline with no fill', () => {
    const { markers } = makeSvgWithMarkers([[0, 0], [1, 1]])

    highlightPoints(markers, [], { colors: ['#ff0000', '#00ff00'], filled: [true, false] })

    const [filled, hollow] = markers.nodes()
    expect(filled.getAttribute('fill')).toBe('#ff0000')
    expect(hollow.getAttribute('fill')).toBe('none')
    expect(hollow.getAttribute('stroke')).toBe('#00ff00')
  })
})

describe('highlightPoints with brush styles', () => {
  it('draws each brushed row in its own brush style', () => {
    const { markers } = makeSvgWithMarkers([[0, 0], [1, 1]])
    const styles = new Map([[1, { colour: '#00ff00', shape: 'square' as const, filled: false }]])

    highlightPoints(markers, [1], { brushStyles: styles, colors: ['#ff0000', '#ff0000'] })

    const [unbrushed, brushed] = markers.nodes()
    expect(unbrushed.getAttribute('fill')).toBe('#ff0000')
    expect(brushed.getAttribute('fill')).toBe('none')
    expect(brushed.getAttribute('stroke')).toBe('#00ff00')
    expect(brushed.getAttribute('d')).toBe(markerPath('square', 3))
  })

  it('outlines a filled brushed row in its own brush colour', () => {
    const { markers } = makeSvgWithMarkers([[0, 0], [1, 1]])
    const styles = new Map([[1, { colour: '#00ff00', shape: 'circle' as const, filled: true }]])

    highlightPoints(markers, [1], { brushStyles: styles, colors: ['#ff0000', '#ff0000'] })

    const [, brushed] = markers.nodes()
    expect(brushed.getAttribute('fill')).toBe('#00ff00')
    expect(brushed.getAttribute('stroke')).toBe('#00ff00')
  })
})

describe('attachEmbeddingBrush', () => {
  it('adds a brush layer to the plot', () => {
    const { svg, markers } = makeSvgWithMarkers([[10, 10]])

    attachEmbeddingBrush(svg, markers, [480, 480], () => {})

    expect(svg.querySelector('.brush')).not.toBeNull()
  })
})
