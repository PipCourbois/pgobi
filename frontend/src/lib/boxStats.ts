/**
 * Box plot statistics for one column: quartiles, median, whiskers and outliers.
 *
 * Quartiles use linear interpolation between sorted values (the common "type 7" method).
 * Whiskers reach the furthest value within 1.5 interquartile ranges of the box; anything
 * beyond is drawn as an outlier.
 */

export interface BoxSummary {
  q1: number
  median: number
  q3: number
  whiskerLow: number
  whiskerHigh: number
  outliers: number[]
}

/** The p-quantile (0 to 1) of values already sorted ascending */
export function quantileSorted(sorted: number[], p: number): number {
  if (sorted.length === 0) return Number.NaN
  const position = (sorted.length - 1) * p
  const below = Math.floor(position)
  const above = Math.ceil(position)
  return sorted[below] + (sorted[above] - sorted[below]) * (position - below)
}

/** Each value in units of its column's standard deviation, from its column's mean. Missing values stay missing. */
export function standardize(values: number[]): number[] {
  const finite = values.filter(Number.isFinite)
  if (finite.length === 0) return values.map(() => Number.NaN)
  const mean = finite.reduce((sum, value) => sum + value, 0) / finite.length
  const spread = Math.sqrt(finite.reduce((sum, value) => sum + (value - mean) ** 2, 0) / finite.length) || 1
  return values.map((value) => (value - mean) / spread)
}

/** The box summary of the finite values. Null when there are none. */
export function boxSummary(values: number[]): BoxSummary | null {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b)
  if (sorted.length === 0) return null

  const q1 = quantileSorted(sorted, 0.25)
  const median = quantileSorted(sorted, 0.5)
  const q3 = quantileSorted(sorted, 0.75)
  const reach = 1.5 * (q3 - q1)
  const inside = sorted.filter((value) => value >= q1 - reach && value <= q3 + reach)
  const outliers = sorted.filter((value) => value < q1 - reach || value > q3 + reach)

  return {
    q1,
    median,
    q3,
    whiskerLow: inside[0],
    whiskerHigh: inside[inside.length - 1],
    outliers,
  }
}
