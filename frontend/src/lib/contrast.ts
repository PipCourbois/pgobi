/**
 * WCAG contrast between two colours.
 *
 * Uses the WCAG 2.2 definition of relative luminance. Text needs 4.5:1 against its
 * background (AA), and graphical marks such as points need 3:1.
 */

import * as d3 from 'd3'

export const TEXT_CONTRAST_AA = 4.5
export const GRAPHIC_CONTRAST_AA = 3

/** A colour channel (0-255) on the linear scale WCAG uses */
function linearChannel(channel: number): number {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

/** Relative luminance of a CSS colour, from 0 (black) to 1 (white) */
export function relativeLuminance(colour: string): number {
  const { r, g, b } = d3.rgb(colour)
  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b)
}

/** Contrast ratio between two CSS colours, from 1 (none) to 21 (black on white) */
export function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground)
  const b = relativeLuminance(background)
  const [light, dark] = a > b ? [a, b] : [b, a]
  return (light + 0.05) / (dark + 0.05)
}
