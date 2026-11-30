/**
 * Guided tour indices: scores for a 2-D projection, used to steer the tour.
 *
 * Holes and central mass follow the definitions in the R package `tourr`
 * (see tourr's interesting-indices.r). The normalising constant uses the
 * projection dimension d = 2. Higher is more interesting for the named index.
 */

export type TourIndex = 'holes' | 'centralMass' | 'lda'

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

/**
 * Class separation in the view: the share of the view's spread that lies between the class
 * centres (between-class variance over total variance). 0 means the classes overlap completely,
 * 1 means each class sits at its own centre. This is our own definition of an LDA-style index,
 * not the one in tourr.
 */
export function ldaIndex(points: [number, number][], labels: string[]): number {
  if (points.length === 0 || labels.length !== points.length) return 0

  const overall = points.reduce(
    (sum, [x, y]) => [sum[0] + x, sum[1] + y] as [number, number],
    [0, 0] as [number, number]
  )
  const mean: [number, number] = [overall[0] / points.length, overall[1] / points.length]

  const groups = new Map<string, { count: number; sumX: number; sumY: number }>()
  points.forEach(([x, y], i) => {
    const group = groups.get(labels[i]) ?? { count: 0, sumX: 0, sumY: 0 }
    groups.set(labels[i], { count: group.count + 1, sumX: group.sumX + x, sumY: group.sumY + y })
  })

  let between = 0
  for (const group of groups.values()) {
    const dx = group.sumX / group.count - mean[0]
    const dy = group.sumY / group.count - mean[1]
    between += group.count * (dx * dx + dy * dy)
  }

  let total = 0
  for (const [x, y] of points) {
    total += (x - mean[0]) ** 2 + (y - mean[1]) ** 2
  }
  return total > 0 ? between / total : 0
}

/** Score a projection with the named index. LDA needs a class label per point; without them it scores 0 */
export function scoreProjection(index: TourIndex, points: [number, number][], labels: string[] = []): number {
  if (index === 'lda') return ldaIndex(points, labels)
  return index === 'holes' ? holesIndex(points) : centralMassIndex(points)
}
