/**
 * Plot theme: the colours and type sizes every plot draws with.
 *
 * Plots take a Theme (defaulting to DEFAULT_THEME) instead of hard-coding styling,
 * so a theme picker can later swap the whole look in one place.
 * DEFAULT_THEME reproduces the look the plots had before themes existed.
 */

import * as d3 from 'd3'

export interface ThemeColours {
  /** Point fill when no colour column applies */
  point: string
  /** Outline of a filled, unbrushed point */
  pointOutline: string
  /** Highlight for brushed rows where no brush style applies (1-D plots, projections) */
  brushed: string
  /** Rectangle brush while dragging */
  brushArea: string
  brushAreaEdge: string
  /** Lasso and polygon brush fill (translucent) */
  shapeBrushFill: string
  /** Light fill of areas, boxes and violins in 1-D plots */
  areaFill: string
  /** Histogram and bar fill */
  barFill: string
  /** Bar fill in the categorical bar chart */
  categoryBar: string
  /** Curves and the edges of boxes and violins */
  curve: string
  /** Box-plot outliers */
  outlier: string
  /** Plain axis lines drawn by hand (1-D plots, bar chart) */
  axisLine: string
  /** Axis lines drawn in parallel coordinates */
  axisStrong: string
  /** Secondary text: tick and range labels */
  textMuted: string
  /** Main text: column names and axis titles */
  text: string
  /** Emphasised text: selected values, axis headers */
  textStrong: string
  /** Panel border around each plot */
  panelBorder: string
  /** Background of plot panels, SPLOM cells and exported images */
  background: string
  /** A hidden cell (below the correlation threshold) */
  emptyCell: string
  /** Correlation colours at -1, 0 and +1 */
  negative: string
  neutral: string
  positive: string
}

export interface ThemeFonts {
  /** CSS font stack for plot text; 'inherit' uses the page font */
  family: string
  /** Headline numbers in summary tiles */
  headline: number
  /** Ticks and small labels */
  small: number
  /** Axis and column labels */
  label: number
  /** Axis titles */
  title: number
  titleWeight: string
}

export interface Theme {
  name: string
  colours: ThemeColours
  /** Colours for categories, in order */
  categorical: readonly string[]
  fonts: ThemeFonts
  /** Draw plots with wobbly, hand-drawn lines */
  sketchy: boolean
}

export const DEFAULT_THEME: Theme = {
  name: 'Default',
  colours: {
    point: '#3b82f6',
    pointOutline: '#1e40af',
    brushed: '#f59e0b',
    brushArea: '#3b82f6',
    brushAreaEdge: '#2563eb',
    shapeBrushFill: 'rgba(59,130,246,0.15)',
    areaFill: '#bfdbfe',
    barFill: '#93c5fd',
    categoryBar: '#3b82f6',
    curve: '#2563eb',
    outlier: '#6b7280',
    axisLine: '#9ca3af',
    axisStrong: '#374151',
    textMuted: '#4b5563',
    text: '#374151',
    textStrong: '#111827',
    panelBorder: '#e5e7eb',
    background: '#ffffff',
    emptyCell: '#f3f4f6',
    negative: '#0000ff',
    neutral: '#ffffff',
    positive: '#ff0000',
  },
  categorical: d3.schemeCategory10,
  fonts: {
    family: 'inherit',
    headline: 24,
    small: 10,
    label: 11,
    title: 12,
    titleWeight: '500',
  },
  sketchy: false,
}

/** An ordinal scale over the theme's categorical palette */
export function categoricalScale(theme: Theme, domain: string[]): d3.ScaleOrdinal<string, string> {
  return d3.scaleOrdinal<string, string>(theme.categorical).domain(domain)
}

/**
 * The plot theme in use. A fixed theme for now; the theme picker (Phase 7, step 4)
 * will make this read the chosen theme, so components already call it.
 */
export function useTheme(): Theme {
  return DEFAULT_THEME
}
