/**
 * Preset choices for dropdowns that feed expensive projection runs
 */

/** Presets that fit under a cap; if none fit, the cap itself is the only choice */
export function presetsUpTo(presets: number[], cap: number): number[] {
  const fitting = presets.filter((value) => value <= cap)
  return fitting.length > 0 ? fitting : [cap]
}

/** The requested value if it is allowed, otherwise the largest allowed preset */
export function clampToPresets(requested: number, allowed: number[]): number {
  if (allowed.includes(requested)) return requested
  return Math.max(...allowed.filter((value) => value <= requested), allowed[0])
}
