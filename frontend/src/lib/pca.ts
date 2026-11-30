/**
 * PCA helpers for the scree plot
 */

/** Running total of explained variance, e.g. [0.6, 0.3, 0.1] -> [0.6, 0.9, 1.0] */
export function cumulativeVariance(ratios: number[]): number[] {
  let total = 0
  return ratios.map((ratio) => {
    total += ratio
    return total
  })
}
