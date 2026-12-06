/**
 * Plot sizes that fit the space a workspace panel gives them.
 *
 * Panels measure the room left for the plot (after its controls) and plots draw at that size,
 * so they neither spill out of the panel nor leave it half empty. Below a minimum the plot
 * keeps the minimum and the panel scrolls, so axes and labels stay readable.
 */

export interface PlotSize {
  width: number
  height: number
}

/** Smallest plot that still has room for axes, labels and a usable brush */
export const MIN_PLOT_WIDTH = 220
export const MIN_PLOT_HEIGHT = 180

/** The 1px frame drawn round each plot, on both sides */
export const FRAME = 2

export interface FitOptions {
  /** Same width and height, the smaller of the two (projections, matrices) */
  square?: boolean
  /** Height the plot needs whatever the room, such as one row per column (box and violin plots) */
  minHeight?: number
}

/** The plot size for this much room: whole pixels, inside the frame, never below the minimum */
export function fitPlotSize(room: PlotSize, { square = false, minHeight = 0 }: FitOptions = {}): PlotSize {
  const width = Math.max(MIN_PLOT_WIDTH, Math.floor(room.width - FRAME))
  const height = Math.max(MIN_PLOT_HEIGHT, minHeight, Math.floor(room.height - FRAME))
  if (!square) return { width, height }
  const side = Math.max(MIN_PLOT_WIDTH, Math.min(width, height))
  return { width: side, height: side }
}

/** Smallest scatterplot-matrix cell that keeps points and column names readable */
export const MIN_SPLOM_CELL = 60

/** Cell size for a scatterplot matrix of `count` columns in a square of `side` pixels */
export function splomCellSize(side: number, count: number, padding: number): number {
  if (count <= 0) return MIN_SPLOM_CELL
  return Math.max(MIN_SPLOM_CELL, Math.floor((side - 2 * padding) / count))
}

/** Correlation matrix cells: big enough to click, small enough that a wide panel is not all matrix */
export const MIN_MATRIX_CELL = 24
export const MAX_MATRIX_CELL = 64
/** Cells at least this size have room to print their correlation */
export const MATRIX_CELL_WITH_VALUE = 34

/** Cell size for a correlation matrix of `count` columns in `width` pixels, after the row labels */
export function matrixCellSize(width: number, count: number, labelWidth: number): number {
  if (count <= 0) return MAX_MATRIX_CELL
  const fitted = Math.floor((width - labelWidth) / count)
  return Math.min(MAX_MATRIX_CELL, Math.max(MIN_MATRIX_CELL, fitted))
}

/** Narrowest a PCA chart may be when two sit side by side */
export const MIN_SIDE_BY_SIDE_CHART = 300
/** Height of a PCA chart as a share of its width (the old 320 x 220) */
const PCA_CHART_ASPECT = 220 / 320

/**
 * Size of each of the two PCA charts (variance explained, first two components) in `width` pixels:
 * side by side when each gets at least MIN_SIDE_BY_SIDE_CHART, otherwise stacked at full width
 */
export function pcaChartSize(width: number, gap: number): PlotSize {
  const half = Math.floor((width - gap) / 2)
  const chartWidth = Math.max(MIN_PLOT_WIDTH, half >= MIN_SIDE_BY_SIDE_CHART ? half : Math.floor(width))
  return { width: chartWidth, height: Math.round(chartWidth * PCA_CHART_ASPECT) }
}
