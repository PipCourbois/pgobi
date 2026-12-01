/**
 * Kernel density estimation for one numeric column.
 *
 * A Gaussian kernel is placed on every finite value and the curves are summed.
 * The bandwidth sets how wide each kernel is: small values show every bump,
 * large values smooth the curve out. The default follows Silverman's rule of thumb.
 */

export const DENSITY_GRID_POINTS = 200
export const MIN_BANDWIDTH_FACTOR = 0.25
export const MAX_BANDWIDTH_FACTOR = 3
export const DEFAULT_BANDWIDTH_FACTOR = 1

/** How far the curve extends past the data, in bandwidths */
const TAIL_BANDWIDTHS = 3

export interface DensityPoint {
  x: number
  density: number
}

export interface DensitySettings {
  column: string | null
  bandwidthFactor: number
}

function finiteValues(values: number[]): number[] {
  return values.filter(Number.isFinite)
}

/** Silverman's rule of thumb: 1.06 × standard deviation × n^(-1/5). Falls back to 1 for flat data. */
export function silvermanBandwidth(values: number[]): number {
  const finite = finiteValues(values)
  if (finite.length < 2) return 1

  const mean = finite.reduce((sum, value) => sum + value, 0) / finite.length
  const variance = finite.reduce((sum, value) => sum + (value - mean) ** 2, 0) / finite.length
  const bandwidth = 1.06 * Math.sqrt(variance) * finite.length ** (-1 / 5)
  return Number.isFinite(bandwidth) && bandwidth > 0 ? bandwidth : 1
}

/** The estimated density on an evenly spaced grid. Empty when there are no finite values. */
export function kernelDensity(values: number[], bandwidth: number, gridPoints = DENSITY_GRID_POINTS): DensityPoint[] {
  const finite = finiteValues(values)
  if (finite.length === 0 || bandwidth <= 0) return []

  const min = finite.reduce((lowest, value) => Math.min(lowest, value), Number.POSITIVE_INFINITY)
  const max = finite.reduce((highest, value) => Math.max(highest, value), Number.NEGATIVE_INFINITY)
  const start = min - TAIL_BANDWIDTHS * bandwidth
  const end = max + TAIL_BANDWIDTHS * bandwidth
  const normalising = 1 / (finite.length * bandwidth * Math.sqrt(2 * Math.PI))

  return Array.from({ length: gridPoints }, (_, i) => {
    const x = start + ((end - start) * i) / (gridPoints - 1)
    let sum = 0
    for (const value of finite) {
      const z = (x - value) / bandwidth
      sum += Math.exp(-0.5 * z * z)
    }
    return { x, density: sum * normalising }
  })
}

/** A density panel's column and bandwidth factor, from its stored settings; falls back to defaults */
export function densitySettingsOf(settings: Record<string, unknown>, numericColumns: string[]): DensitySettings {
  const stored = settings.column
  const column = typeof stored === 'string' && numericColumns.includes(stored) ? stored : (numericColumns[0] ?? null)
  const requested = typeof settings.bandwidthFactor === 'number' ? settings.bandwidthFactor : DEFAULT_BANDWIDTH_FACTOR
  const bandwidthFactor = Math.min(MAX_BANDWIDTH_FACTOR, Math.max(MIN_BANDWIDTH_FACTOR, requested))
  return { column, bandwidthFactor }
}
