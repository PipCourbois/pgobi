/**
 * Small multiples: one 1-D plot per column, laid out in a grid.
 *
 * The grid is three cells across. It opens with the first twelve numeric columns and
 * shows at most twenty-four, so a wide dataset cannot produce an unreadable page.
 */

export const MULTIPLE_COLUMNS_PER_ROW = 3
export const DEFAULT_MULTIPLE_COLUMNS = 12
export const MAX_MULTIPLE_COLUMNS = 24

export type MultipleShape = 'histogram' | 'density'

/** The shape a small multiples panel draws in each cell; histogram unless the panel says density */
export function multipleShapeOf(settings: Record<string, unknown>): MultipleShape {
  return settings.shape === 'density' ? 'density' : 'histogram'
}
