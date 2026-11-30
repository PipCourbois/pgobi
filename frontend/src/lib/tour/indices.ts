/**
 * Guided tour indices: scores for a 2-D projection, used to steer the tour.
 *
 * Holes and central mass follow the definitions in the R package `tourr`
 * (see tourr's interesting-indices.r). The normalising constant uses the
 * projection dimension d = 2. Higher is more interesting for the named index.
 */

export type TourIndex = 'holes' | 'centralMass'

const PROJECTION_DIMENSIONS = 2

/** Points far from the centre raise the index; points piled at the centre lower it */
export function holesIndex(points: [number, number][]): number {
  if (points.length === 0) return 0

  const meanCentreWeight =
    points.reduce((sum, [x, y]) => sum + Math.exp(-0.5 * (x * x + y * y)), 0) / points.length
  const numerator = 1 - meanCentreWeight
  const denominator = 1 - Math.exp(-PROJECTION_DIMENSIONS / 2)
  return numerator / denominator
}

/** The mirror image of holes: higher when the points concentrate at the centre */
export function centralMassIndex(points: [number, number][]): number {
  return 1 - holesIndex(points)
}

export function scoreProjection(index: TourIndex, points: [number, number][]): number {
  return index === 'holes' ? holesIndex(points) : centralMassIndex(points)
}
