/**
 * Mosaic plot layout: rectangles whose area is the share of rows in each pair of categories.
 * Each column is one category of the first variable, as wide as its share of rows; inside it,
 * the rows are stacked by the second variable's categories.
 */

export interface MosaicRect {
  column: number // index of the first variable's category
  row: number // index of the second variable's category
  x: number
  y: number
  width: number
  height: number
}

/**
 * Rectangles for a table of counts (table[column][row]) that fill a width × height area.
 * Empty cells are left out.
 */
export function mosaicRects(table: number[][], width: number, height: number): MosaicRect[] {
  const grandTotal = table.reduce((sum, line) => sum + line.reduce((a, b) => a + b, 0), 0)
  if (grandTotal === 0) return []

  const rects: MosaicRect[] = []
  let x = 0
  table.forEach((line, column) => {
    const columnTotal = line.reduce((a, b) => a + b, 0)
    const columnWidth = (width * columnTotal) / grandTotal
    let y = 0
    line.forEach((count, row) => {
      if (count === 0 || columnTotal === 0) return
      const cellHeight = (height * count) / columnTotal
      rects.push({ column, row, x, y, width: columnWidth, height: cellHeight })
      y += cellHeight
    })
    x += columnWidth
  })
  return rects
}
