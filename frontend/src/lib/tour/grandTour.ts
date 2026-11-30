/**
 * Grand tour math
 *
 * A grand tour shows many 2-D projections of high-dimensional data, one after
 * another, by moving smoothly between random projection frames.
 *
 * A frame is two orthonormal vectors in data space. Each data row is projected
 * onto them to get an (x, y) point.
 */

export type Vector = number[]
export type Frame = [Vector, Vector]
export type Random = () => number

export interface TourState {
  dimension: number
  segmentStart: Frame // frame the current move began from
  current: Frame // frame to draw right now
  target: Frame // frame the tour is moving toward
  progress: number // 0 at segmentStart, 1 at target
  history: Frame[] // earlier segment starts, oldest first, so the tour can run backward
}

/** Most visited frames kept for running backward; older ones are dropped to bound memory */
export const MAX_HISTORY = 500

/** Deterministic pseudo-random numbers in [0, 1), so tours can be repeated */
export function createSeededRandom(seed: number): Random {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function dot(a: Vector, b: Vector): number {
  return a.reduce((sum, value, i) => sum + value * b[i], 0)
}

function scale(vector: Vector, factor: number): Vector {
  return vector.map((value) => value * factor)
}

function subtract(a: Vector, b: Vector): Vector {
  return a.map((value, i) => value - b[i])
}

function normalize(vector: Vector): Vector {
  const length = Math.sqrt(dot(vector, vector))
  return scale(vector, 1 / length)
}

/** Standard normal sample (Box-Muller); normal vectors give uniform directions */
function randomGaussian(random: Random): number {
  const u = 1 - random() // in (0, 1], so log is finite
  const v = random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function randomUnitVector(dimension: number, random: Random): Vector {
  const vector = Array.from({ length: dimension }, () => randomGaussian(random))
  return normalize(vector)
}

/** Gram-Schmidt: turn two independent vectors into an orthonormal frame */
export function orthonormalize([a, b]: Frame): Frame {
  const first = normalize(a)
  const residual = subtract(b, scale(first, dot(b, first)))
  return [first, normalize(residual)]
}

/** A random orthonormal 2-D frame in the given number of dimensions */
export function randomFrame(dimension: number, random: Random): Frame {
  return orthonormalize([randomUnitVector(dimension, random), randomUnitVector(dimension, random)])
}

/**
 * Move between two frames: interpolate each vector, then re-orthonormalize.
 * Keeps the frame valid at every step.
 */
export function interpolateFrame(from: Frame, to: Frame, t: number): Frame {
  const blend = (a: Vector, b: Vector): Vector => a.map((value, i) => value + t * (b[i] - value))
  return orthonormalize([blend(from[0], to[0]), blend(from[1], to[1])])
}

/** Project each row onto the frame, giving one (x, y) point per row */
export function projectPoints(rows: number[][], frame: Frame): [number, number][] {
  return rows.map((row) => [dot(row, frame[0]), dot(row, frame[1])])
}

export function createTour(dimension: number, random: Random): TourState {
  const start = randomFrame(dimension, random)
  return {
    dimension,
    segmentStart: start,
    current: start,
    target: randomFrame(dimension, random),
    progress: 0,
    history: [],
  }
}

/** Frame time the speed is measured against: one step per frame at 60 frames per second */
export const REFERENCE_FRAME_MS = 1000 / 60

/** Longest gap counted as movement, so a hidden tab does not make the tour jump */
const MAX_STEP_MS = 100

/**
 * How far to move this frame. The speed is per reference frame, so the pace is
 * the same on 60 Hz and 120 Hz screens.
 */
export function stepForElapsed(speedPerFrame: number, elapsedMs: number): number {
  const counted = Math.min(Math.max(elapsedMs, 0), MAX_STEP_MS)
  return (speedPerFrame * counted) / REFERENCE_FRAME_MS
}

/**
 * Advance the tour by `step` (0 to 1 of the current move).
 * When a move finishes, the tour starts a new one toward a random frame.
 */
/**
 * Advance the tour by `step`. When a move finishes, the next target is chosen by
 * `chooseTarget` (given the frame the move ended on), or is a random frame by default.
 */
export function advanceTour(
  state: TourState,
  step: number,
  random: Random,
  chooseTarget?: (from: Frame) => Frame
): TourState {
  const progress = state.progress + step

  if (progress >= 1) {
    return {
      dimension: state.dimension,
      segmentStart: state.target,
      current: state.target,
      target: chooseTarget ? chooseTarget(state.target) : randomFrame(state.dimension, random),
      progress: 0,
      history: appendHistory(state.history, state.segmentStart),
    }
  }

  return {
    ...state,
    current: interpolateFrame(state.segmentStart, state.target, progress),
    progress,
  }
}

/** How far one search trial moves the frame; small steps keep the next move gentle */
const SEARCH_STEP = 0.2
/** Trial frames tried per guided move */
const SEARCH_TRIALS = 30

/** A frame near `frame`, nudged in every direction by at most about `size` */
function perturbFrame(frame: Frame, size: number, random: Random): Frame {
  const dimension = frame[0].length
  const noiseA = randomUnitVector(dimension, random)
  const noiseB = randomUnitVector(dimension, random)
  return orthonormalize([
    frame[0].map((value, i) => value + size * noiseA[i]),
    frame[1].map((value, i) => value + size * noiseB[i]),
  ])
}

/**
 * Hill-climb from `start`: try small random changes to the frame and keep each one
 * that raises the score of the projected rows. Returns the best frame found.
 */
export function climbFrame(
  start: Frame,
  rows: number[][],
  score: (projected: [number, number][]) => number,
  random: Random
): Frame {
  let best = start
  let bestScore = score(projectPoints(rows, start))

  for (let trial = 0; trial < SEARCH_TRIALS; trial++) {
    const candidate = perturbFrame(best, SEARCH_STEP, random)
    const candidateScore = score(projectPoints(rows, candidate))
    if (candidateScore > bestScore) {
      best = candidate
      bestScore = candidateScore
    }
  }
  return best
}

function appendHistory(history: Frame[], frame: Frame): Frame[] {
  const next = [...history, frame]
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next
}

/**
 * Run the tour backward by `step` (0 to 1 of a move), retracing the frames it has visited.
 * Stops at the first frame when there is no history left.
 */
export function rewindTour(state: TourState, step: number): TourState {
  const progress = state.progress - step

  if (progress >= 0) {
    return {
      ...state,
      current: interpolateFrame(state.segmentStart, state.target, progress),
      progress,
    }
  }

  const previous = state.history[state.history.length - 1]
  if (previous === undefined) {
    return { ...state, current: state.segmentStart, progress: 0 }
  }

  // Cross back over the segment start: the move now runs from the previous frame up to this one
  const rewoundProgress = 1 + progress
  return {
    dimension: state.dimension,
    segmentStart: previous,
    current: interpolateFrame(previous, state.segmentStart, rewoundProgress),
    target: state.segmentStart,
    progress: rewoundProgress,
    history: state.history.slice(0, -1),
  }
}

/** Put the tour on a given frame and stop moving from there. Earlier frames are forgotten. */
export function jumpTour(state: TourState, frame: Frame): TourState {
  return {
    ...state,
    segmentStart: frame,
    current: frame,
    target: frame,
    progress: 0,
    history: [],
  }
}

/** One row per data column: its weight on each of the two projection axes */
export interface FrameLoading {
  name: string
  x: number
  y: number
}

export function frameLoadings(frame: Frame, names: string[]): FrameLoading[] {
  return names.map((name, i) => ({ name, x: frame[0][i], y: frame[1][i] }))
}
