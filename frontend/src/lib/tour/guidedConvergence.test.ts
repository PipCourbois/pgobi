/**
 * Convergence of the guided tour: repeated hill-climb moves on a dataset with known
 * structure should raise the chosen index and then level off.
 */
import { describe, it, expect } from 'vitest'
import { createSeededRandom, randomFrame, climbFrame, projectPoints } from './grandTour'
import { scoreProjection, type TourIndex } from './indices'

const DIMENSION = 4
const CLASS_CENTRES = [
  [0, 0, 0, 0],
  [6, 0, 0, 0],
  [0, 6, 0, 0],
]
const ROWS_PER_CLASS = 60
const MOVES = 60
/** The last this many moves must add very little to the index */
const PLATEAU_MOVES = 10
const PLATEAU_GAIN = 0.02
/** The index must rise at least this much from the random starting frame */
const MIN_RISE = 0.05

/** Gaussian noise via Box-Muller, from the seeded generator */
function gaussian(next: () => number): number {
  const u = Math.max(next(), 1e-12)
  const v = next()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

/** Three classes of points around separate centres in four dimensions */
function clusteredData(seed: number): { rows: number[][]; labels: string[] } {
  const next = createSeededRandom(seed)
  const rows: number[][] = []
  const labels: string[] = []
  CLASS_CENTRES.forEach((centre, classIndex) => {
    for (let i = 0; i < ROWS_PER_CLASS; i++) {
      rows.push(centre.map((value) => value + gaussian(next)))
      labels.push(`class ${classIndex}`)
    }
  })
  return { rows, labels }
}

/** The index at the start and after each move, for a tour that climbs from its last frame */
function guidedHistory(index: TourIndex, rows: number[][], labels: string[], seed: number): number[] {
  const random = createSeededRandom(seed)
  const score = (projected: [number, number][]) => scoreProjection(index, projected, labels)
  let frame = randomFrame(DIMENSION, random)
  const history = [score(projectPoints(rows, frame))]
  for (let move = 0; move < MOVES; move++) {
    frame = climbFrame(frame, rows, score, random)
    history.push(score(projectPoints(rows, frame)))
  }
  return history
}

describe('guided tour convergence', () => {
  const { rows, labels } = clusteredData(11)

  it.each<TourIndex>(['holes', 'lda'])('%s never gets worse with each move', (index) => {
    const history = guidedHistory(index, rows, labels, 3)
    for (let i = 1; i < history.length; i++) {
      expect(history[i]).toBeGreaterThanOrEqual(history[i - 1])
    }
  })

  it.each<TourIndex>(['holes', 'lda'])('%s rises from the random start', (index) => {
    const history = guidedHistory(index, rows, labels, 3)
    const rise = history[history.length - 1] - history[0]
    expect(rise).toBeGreaterThan(MIN_RISE)
  })

  it.each<TourIndex>(['holes', 'lda'])('%s levels off in the last moves', (index) => {
    const history = guidedHistory(index, rows, labels, 3)
    const lateGain = history[MOVES] - history[MOVES - PLATEAU_MOVES]
    expect(lateGain).toBeLessThanOrEqual(PLATEAU_GAIN)
  })

  it('the same seed gives the same path', () => {
    expect(guidedHistory('holes', rows, labels, 5)).toEqual(guidedHistory('holes', rows, labels, 5))
  })
})
