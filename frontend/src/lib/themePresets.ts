/**
 * Candidate plot themes for the theme preview page (Phase 7, step 2).
 *
 * Ideas come from ggplot2 themes and Plotly templates; names and colour values are ours.
 * Each preset is built from DEFAULT_THEME, so a field a preset leaves out keeps the default.
 */

import { DEFAULT_THEME, type Theme, type ThemeColours, type ThemeFonts } from './theme'

export interface ThemePreset {
  id: string
  /** Short label for talking about it: A, B, C... */
  letter: string
  theme: Theme
  /** What the theme looks like, in plain words */
  summary: string
  /** When to pick it */
  goodFor: string
}

interface ThemeOverrides {
  name: string
  colours?: Partial<ThemeColours>
  categorical?: readonly string[]
  fonts?: Partial<ThemeFonts>
  sketchy?: boolean
  paintsSurface?: boolean
}

/** A new theme: the default with these values replaced */
export function themeFrom(base: Theme, overrides: ThemeOverrides): Theme {
  return {
    name: overrides.name,
    colours: { ...base.colours, ...overrides.colours },
    categorical: overrides.categorical ?? base.categorical,
    fonts: { ...base.fonts, ...overrides.fonts },
    sketchy: overrides.sketchy ?? base.sketchy,
    // A new theme changes the look, so it paints its plot areas unless told not to
    paintsSurface: overrides.paintsSurface ?? true,
  }
}

/** Okabe and Ito's colour-blind-safe palette, strongest colours first */
const OKABE_ITO = ['#0072B2', '#D55E00', '#009E73', '#CC79A7', '#E69F00', '#56B4E9', '#F0E442', '#000000']

const SCIENTIFIC = themeFrom(DEFAULT_THEME, {
  name: 'Scientific',
  colours: {
    point: '#0072B2',
    pointOutline: '#00466e',
    brushed: '#000000',
    brushArea: '#000000',
    brushAreaEdge: '#000000',
    shapeBrushFill: 'rgba(0,0,0,0.08)',
    areaFill: '#cfe3f0',
    barFill: '#7fb2d6',
    categoryBar: '#0072B2',
    curve: '#0072B2',
    outlier: '#4d4d4d',
    axisLine: '#333333',
    axisStrong: '#1a1a1a',
    textMuted: '#4d4d4d',
    text: '#1a1a1a',
    textStrong: '#000000',
    panelBorder: '#333333',
    emptyCell: '#f2f2f2',
    negative: '#0072B2',
    positive: '#D55E00',
  },
  categorical: OKABE_ITO,
  fonts: { family: "Georgia, 'Times New Roman', serif", titleWeight: '400' },
})

const MINIMALIST = themeFrom(DEFAULT_THEME, {
  name: 'Minimalist',
  colours: {
    point: '#8c8c8c',
    pointOutline: '#737373',
    brushed: '#e4572e',
    brushArea: '#e4572e',
    brushAreaEdge: '#e4572e',
    shapeBrushFill: 'rgba(228,87,46,0.10)',
    areaFill: '#ececec',
    barFill: '#c8c8c8',
    categoryBar: '#8c8c8c',
    curve: '#737373',
    outlier: '#a3a3a3',
    axisLine: '#d4d4d4',
    axisStrong: '#bdbdbd',
    textMuted: '#6b6b6b',
    text: '#525252',
    textStrong: '#262626',
    panelBorder: '#f0f0f0',
    emptyCell: '#fafafa',
  },
  categorical: ['#4a6fa5', '#c08552', '#6a994e', '#8e7dbe', '#b56576', '#5f7470'],
  fonts: { family: "'Helvetica Neue', Arial, sans-serif", titleWeight: '400' },
})

const EXECUTIVE = themeFrom(DEFAULT_THEME, {
  name: 'Executive dashboard',
  colours: {
    point: '#1e3a5f',
    pointOutline: '#0f1f33',
    brushed: '#f2a900',
    brushArea: '#f2a900',
    brushAreaEdge: '#b07d00',
    shapeBrushFill: 'rgba(242,169,0,0.12)',
    areaFill: '#dbe4ee',
    barFill: '#8da9c4',
    categoryBar: '#1e3a5f',
    curve: '#1e3a5f',
    outlier: '#64748b',
    axisLine: '#cbd5e1',
    axisStrong: '#334155',
    textMuted: '#475569',
    text: '#1e293b',
    textStrong: '#0f172a',
    panelBorder: '#e2e8f0',
    emptyCell: '#f1f5f9',
    negative: '#1e3a5f',
    positive: '#c44536',
  },
  categorical: ['#1e3a5f', '#2a9d8f', '#8d5a97', '#c44536', '#5c4d7d', '#8d99ae'],
  fonts: { family: "'Segoe UI', system-ui, sans-serif", headline: 36, title: 14, titleWeight: '700' },
})

const XKCD = themeFrom(DEFAULT_THEME, {
  name: 'xkcd',
  colours: {
    point: '#1f4e9c',
    pointOutline: '#111111',
    brushed: '#d9480f',
    brushArea: '#d9480f',
    brushAreaEdge: '#111111',
    areaFill: '#dbe7f7',
    barFill: '#9bb8e3',
    categoryBar: '#1f4e9c',
    curve: '#111111',
    outlier: '#111111',
    axisLine: '#111111',
    axisStrong: '#111111',
    textMuted: '#333333',
    text: '#111111',
    textStrong: '#111111',
    panelBorder: '#111111',
  },
  categorical: ['#1f4e9c', '#c2185b', '#2b8a3e', '#862e9c', '#a07d00'],
  // No font is bundled: these are fonts the system may already have
  fonts: { family: "'Comic Neue', 'Comic Sans MS', 'Chalkboard SE', cursive", label: 12, title: 14 },
  sketchy: true,
})

const DARK = themeFrom(DEFAULT_THEME, {
  name: 'Dark',
  colours: {
    point: '#60a5fa',
    pointOutline: '#93c5fd',
    brushed: '#fbbf24',
    brushArea: '#fbbf24',
    brushAreaEdge: '#fbbf24',
    shapeBrushFill: 'rgba(251,191,36,0.15)',
    areaFill: '#1e3a5f',
    barFill: '#3b82f6',
    categoryBar: '#60a5fa',
    curve: '#60a5fa',
    outlier: '#9ca3af',
    axisLine: '#4b5563',
    axisStrong: '#9ca3af',
    textMuted: '#9ca3af',
    text: '#e5e7eb',
    textStrong: '#f9fafb',
    panelBorder: '#374151',
    background: '#111827',
    emptyCell: '#1f2937',
    negative: '#3b82f6',
    neutral: '#111827',
    positive: '#ef4444',
  },
  categorical: ['#60a5fa', '#f87171', '#34d399', '#c084fc', '#fbbf24', '#22d3ee'],
})

/** Themes the user can choose in the app (the rest are only on the preview page) */
export const BUILT_THEME_IDS: readonly string[] = ['default', 'scientific', 'dark']

/** The theme with this id, or Default for an unknown id (for example one saved by a later version) */
export function themeById(id: string): Theme {
  return THEME_PRESETS.find((preset) => preset.id === id)?.theme ?? DEFAULT_THEME
}

/**
 * The next brush's colour after a theme change: it follows the new theme's brush colour,
 * unless the user picked their own colour (one that is not the old theme's brush colour).
 */
export function nextBrushColour(current: string, from: Theme, to: Theme): string {
  return current.toLowerCase() === from.colours.brushed.toLowerCase() ? to.colours.brushed : current
}

export const THEME_PRESETS: readonly ThemePreset[] = [
  {
    id: 'default',
    letter: 'A',
    theme: DEFAULT_THEME,
    summary: 'The current look: blue points, orange brushing, light grey frames.',
    goodFor: 'Keeping things as they are.',
  },
  {
    id: 'scientific',
    letter: 'B',
    theme: SCIENTIFIC,
    summary: 'White panel with a dark frame, serif labels, colour-blind-safe colours.',
    goodFor: 'Papers, reports and anyone with colour-vision deficiency.',
  },
  {
    id: 'minimalist',
    letter: 'C',
    theme: MINIMALIST,
    summary: 'Almost no chrome: grey points, faint lines, one red accent for brushing.',
    goodFor: 'Letting the brushed rows stand out from everything else.',
  },
  {
    id: 'executive',
    letter: 'D',
    theme: EXECUTIVE,
    summary: 'Navy and gold, bold titles and large headline numbers.',
    goodFor: 'Summaries for people who want the numbers first.',
  },
  {
    id: 'xkcd',
    letter: 'E',
    theme: XKCD,
    summary: 'Hand-drawn wobbly lines and a comic-style font.',
    goodFor: 'Talks and informal sharing, where a sketch signals "rough analysis".',
  },
  {
    id: 'dark',
    letter: 'F',
    theme: DARK,
    summary: 'Dark background with bright points and a gold brush.',
    goodFor: 'Dim rooms, long sessions and projectors.',
  },
]
