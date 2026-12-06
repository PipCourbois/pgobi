import { describe, expect, it } from 'vitest'
import * as d3 from 'd3'
import { nextBrushColour, THEME_PRESETS, themeById, themeFrom } from './themePresets'
import { DEFAULT_THEME, plotSurfaceProps } from './theme'
import { contrastRatio, GRAPHIC_CONTRAST_AA, TEXT_CONTRAST_AA } from './contrast'

/** Categories the preview's sample data uses, so the first three colours must be readable */
const SAMPLE_GROUPS = 3
/** CIELAB distance between the brush colour and any group colour; about 25 is an easily seen difference */
const MIN_BRUSH_DISTANCE = 25

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for a colour on itself', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#3b82f6', '#3b82f6')).toBeCloseTo(1, 5)
  })
})

describe('themeFrom', () => {
  it('replaces only the given values and leaves the base unchanged', () => {
    const theme = themeFrom(DEFAULT_THEME, { name: 'Test', colours: { point: '#000000' } })
    expect(theme.colours.point).toBe('#000000')
    expect(theme.colours.brushed).toBe(DEFAULT_THEME.colours.brushed)
    expect(DEFAULT_THEME.colours.point).toBe('#3b82f6')
  })
})

describe.each(THEME_PRESETS.map((preset) => [preset.theme.name, preset.theme] as const))(
  '%s theme contrast (WCAG 2.2 AA)',
  (_, theme) => {
    const { background } = theme.colours

    it.each(['text', 'textMuted', 'textStrong'] as const)('%s is readable on the background', (key) => {
      expect(contrastRatio(theme.colours[key], background)).toBeGreaterThanOrEqual(TEXT_CONTRAST_AA)
    })

    it('points and brushed points stand out from the background', () => {
      expect(contrastRatio(theme.colours.point, background)).toBeGreaterThanOrEqual(GRAPHIC_CONTRAST_AA)
      expect(contrastRatio(theme.colours.brushed, background)).toBeGreaterThan(1.5)
    })

    // Brushed rows must not look like a group: CIELAB distance above a clearly visible gap.
    // Default is exempt for the same reason as below (its brush orange matches category10's orange).
    it.skipIf(theme === DEFAULT_THEME)('the brush colour differs from the first category colours', () => {
      const brushed = d3.lab(theme.colours.brushed)
      theme.categorical.slice(0, SAMPLE_GROUPS).forEach((colour) => {
        const group = d3.lab(colour)
        const distance = Math.hypot(brushed.l - group.l, brushed.a - group.a, brushed.b - group.b)
        expect(distance).toBeGreaterThan(MIN_BRUSH_DISTANCE)
      })
    })

    // Default keeps today's palette (d3 category10), whose orange is 2.5:1 on white.
    // It is a known gap shown on the preview page; the new themes must not repeat it.
    it.skipIf(theme === DEFAULT_THEME)('the first category colours stand out from the background', () => {
      theme.categorical.slice(0, SAMPLE_GROUPS).forEach((colour) => {
        expect(contrastRatio(colour, background)).toBeGreaterThanOrEqual(GRAPHIC_CONTRAST_AA)
      })
    })
  }
)

describe('choosing a theme in the app', () => {
  const dark = themeById('dark')

  it('falls back to Default for an unknown saved theme id', () => {
    expect(themeById('no-such-theme')).toBe(DEFAULT_THEME)
  })

  it('moves the next brush to the new theme colour unless the user picked their own', () => {
    expect(nextBrushColour(DEFAULT_THEME.colours.brushed, DEFAULT_THEME, dark)).toBe(dark.colours.brushed)
    expect(nextBrushColour('#123456', DEFAULT_THEME, dark)).toBe('#123456')
  })

  it('leaves Default plots as they were and paints the new themes', () => {
    expect(plotSurfaceProps(DEFAULT_THEME)).toEqual({ className: undefined, style: {} })
    expect(plotSurfaceProps(dark).style.background).toBe(dark.colours.background)
  })
})
