/**
 * Plot export helpers
 *
 * Serializes a D3-rendered SVG and downloads it as an SVG or PNG file.
 *
 * Usage:
 *   downloadSvg(svgElement, 'scatterplot.svg')
 *   await downloadPng(svgElement, 'scatterplot.png')
 */

import { DEFAULT_THEME } from './theme'

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'

/** PNG pixels per SVG unit, so exported images stay sharp on high-DPI screens */
const PNG_SCALE = 2

/**
 * Serialize an SVG element to markup that stands alone as a file.
 * Works on a copy, so the element on screen is not changed.
 */
export function serializeSvg(svg: SVGSVGElement): string {
  const copy = svg.cloneNode(true) as SVGSVGElement
  copy.setAttribute('xmlns', SVG_NAMESPACE)
  return new XMLSerializer().serializeToString(copy)
}

/** Trigger a browser download for a blob */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/** Download an SVG element as an .svg file */
export function downloadSvg(svg: SVGSVGElement, filename: string): void {
  const blob = new Blob([serializeSvg(svg)], { type: 'image/svg+xml;charset=utf-8' })
  downloadBlob(blob, filename)
}

/** Read the size the SVG was drawn at */
function svgSize(svg: SVGSVGElement): { width: number; height: number } {
  return {
    width: Number(svg.getAttribute('width')) || svg.clientWidth,
    height: Number(svg.getAttribute('height')) || svg.clientHeight,
  }
}

/** Draw the SVG onto a canvas, with a white background */
async function renderSvgToCanvas(svg: SVGSVGElement): Promise<HTMLCanvasElement> {
  const { width, height } = svgSize(svg)
  const svgUrl = URL.createObjectURL(
    new Blob([serializeSvg(svg)], { type: 'image/svg+xml;charset=utf-8' })
  )

  try {
    const image = new Image()
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('Could not render the plot for PNG export'))
      image.src = svgUrl
    })

    const canvas = document.createElement('canvas')
    canvas.width = width * PNG_SCALE
    canvas.height = height * PNG_SCALE

    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('Canvas is not available in this browser')
    }

    context.fillStyle = DEFAULT_THEME.colours.background
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.scale(PNG_SCALE, PNG_SCALE)
    context.drawImage(image, 0, 0, width, height)
    return canvas
  } finally {
    URL.revokeObjectURL(svgUrl)
  }
}

/** Download an SVG element as a .png file */
export async function downloadPng(svg: SVGSVGElement, filename: string): Promise<void> {
  const canvas = await renderSvgToCanvas(svg)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))

  if (!blob) {
    throw new Error('PNG encoding failed')
  }

  downloadBlob(blob, filename)
}
