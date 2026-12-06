/**
 * Visualization Type Definitions
 *
 * Types for scatterplot configuration, axes, encodings, and interactions.
 */

import type { TooltipState } from '../lib/d3/tooltip'
import type { BrushStyle } from '../lib/brushes'
import type { BrushCombine, BrushShape } from '../lib/brushModes'
import type { Theme } from '../lib/theme'

/**
 * Axis configuration
 */
export interface Axis {
  column: string | null
  label: string
  scale: 'linear' | 'log'
  domain?: [number, number]
  categories?: string[] // Set for a text column: each category gets one position on the axis
}

/**
 * Color encoding configuration
 */
export interface ColorEncoding {
  column: string | null
  type: 'categorical' | 'continuous'
  scale?: string[] // Color scale for categorical
}

/**
 * Size encoding configuration
 */
export interface SizeEncoding {
  column: string | null
  range: [number, number] // Min/max point size
}

/**
 * Brush selection (rectangular brush)
 */
export interface BrushSelection {
  x0: number
  y0: number
  x1: number
  y1: number
}

/**
 * Scatterplot configuration
 */
export interface ScatterplotConfig {
  /** Plot styling; DEFAULT_THEME when not given */
  theme?: Theme
  width: number
  height: number
  margin: {
    top: number
    right: number
    bottom: number
    left: number
  }
  xAxis: Axis
  yAxis: Axis
  colorEncoding?: ColorEncoding
  sizeEncoding?: SizeEncoding
  pointRadius: number
  pointOpacity: number
  brushedPointIds?: number[] // Indices of brushed points for highlighting
  brushStyles?: Map<number, BrushStyle> // The brush style of each brushed row
  onBrushEnd?: (selectedIndices: number[]) => void // Callback when brush selection changes
  brushShape?: BrushShape // rectangle (default), lasso or polygon
  brushCombine?: BrushCombine // add (default) or remove the selection from the brushes
  onRemove?: (selectedIndices: number[]) => void // Callback for a removing selection
  onTooltipChange?: (state: TooltipState) => void // Callback when tooltip state changes
  labels?: Record<string, string> // Point labels by row index, shown in the hover tooltip
  onPointInspect?: (rowIndex: number) => void // Shift-click on a point opens its inspector
}

/**
 * Data point for rendering
 * Index maps to row in original dataset
 */
export interface DataPoint {
  index: number
  x: number
  y: number
  color?: string | number
  size?: number
  glyph?: 'circle' | 'square' | 'triangle' | 'diamond' // shape of the marker
  filled?: boolean // filled (true) or hollow (false)
  [key: string]: any // Allow additional properties
}

/**
 * Visualization state (for Zustand store)
 */
export interface VisualizationState {
  // Axes
  xAxis: string | null
  yAxis: string | null

  // Encodings
  colorEncoding: string | null
  sizeEncoding: string | null

  // Brush selection
  brushedPointIds: number[]
  brushShape: BrushShape // how the scatterplot draws a selection
  brushCombine: BrushCombine // whether a selection adds to or removes from the brushes

  // Actions
  setBrushShape: (shape: BrushShape) => void
  setBrushCombine: (combine: BrushCombine) => void
  setXAxis: (column: string | null) => void
  setYAxis: (column: string | null) => void
  setColorEncoding: (column: string | null) => void
  setSizeEncoding: (column: string | null) => void
  setBrushedPoints: (ids: number[]) => void
  clearBrush: () => void
  reset: () => void
}
