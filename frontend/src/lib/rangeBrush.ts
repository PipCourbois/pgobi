/**
 * Range brushing for 1-D plots: the rows whose value falls inside a range on one column.
 */

/** Indices of the values between `low` and `high`, inclusive. Missing values are never selected. */
export function rowsInRange(values: number[], low: number, high: number): number[] {
  const from = Math.min(low, high)
  const to = Math.max(low, high)
  const rows: number[] = []
  values.forEach((value, row) => {
    if (Number.isFinite(value) && value >= from && value <= to) rows.push(row)
  })
  return rows
}
