import { describe, it, expect } from 'vitest'
import { serializeSvg } from './export'

const SVG_NS = 'http://www.w3.org/2000/svg'

function makeSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg') as SVGSVGElement
  svg.setAttribute('width', '300')
  svg.setAttribute('height', '200')
  const circle = document.createElementNS(SVG_NS, 'circle')
  circle.setAttribute('cx', '10')
  circle.setAttribute('cy', '20')
  circle.setAttribute('r', '4')
  svg.appendChild(circle)
  return svg
}

describe('serializeSvg', () => {
  it('adds the SVG namespace so the markup stands alone as a file', () => {
    const markup = serializeSvg(makeSvg())

    expect(markup).toContain(`xmlns="${SVG_NS}"`)
  })

  it('keeps the element size and its drawn content', () => {
    const markup = serializeSvg(makeSvg())

    expect(markup).toContain('width="300"')
    expect(markup).toContain('height="200"')
    expect(markup).toContain('<circle')
    expect(markup).toContain('cx="10"')
  })

  it('does not change the original element', () => {
    const svg = makeSvg()

    serializeSvg(svg)

    expect(svg.getAttribute('xmlns')).toBeNull()
  })
})
