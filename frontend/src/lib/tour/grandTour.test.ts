import { describe, it, expect } from 'vitest'
import {
  createSeededRandom,
  randomFrame,
  orthonormalize,
  interpolateFrame,
  projectPoints,
  createTour,
  advanceTour,
  climbFrame,
  rewindTour,
  frameLoadings,
  stepForElapsed,
  type Frame,
} from './grandTour'

const TOLERANCE = 1e-9

function dot(a: number[], b: number[]): number {
  return a.reduce((sum, value, i) => sum + value * b[i], 0)
}

function expectOrthonormal(frame: Frame): void {
  const [a, b] = frame
  expect(dot(a, a)).toBeCloseTo(1, 9)
  expect(dot(b, b)).toBeCloseTo(1, 9)
  expect(Math.abs(dot(a, b))).toBeLessThan(TOLERANCE)
}

describe('createSeededRandom', () => {
  it('gives the same sequence for the same seed', () => {
    const first = createSeededRandom(42)
    const second = createSeededRandom(42)

    expect([first(), first(), first()]).toEqual([second(), second(), second()])
  })

  it('returns values in [0, 1)', () => {
    const random = createSeededRandom(7)

    for (let i = 0; i < 1000; i++) {
      const value = random()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })
})

describe('randomFrame', () => {
  it('returns two orthonormal vectors of the requested dimension', () => {
    const frame = randomFrame(5, createSeededRandom(1))

    expect(frame[0]).toHaveLength(5)
    expect(frame[1]).toHaveLength(5)
    expectOrthonormal(frame)
  })
})

describe('orthonormalize', () => {
  it('turns any two independent vectors into an orthonormal frame', () => {
    const frame = orthonormalize([
      [3, 0, 0],
      [1, 2, 0],
    ])

    expectOrthonormal(frame)
  })

  it('leaves an already orthonormal frame unchanged', () => {
    const input: Frame = [
      [1, 0, 0],
      [0, 1, 0],
    ]

    const output = orthonormalize(input)

    expect(output[0]).toEqual([1, 0, 0])
    expect(output[1]).toEqual([0, 1, 0])
  })
})

describe('interpolateFrame', () => {
  const start: Frame = [
    [1, 0, 0, 0],
    [0, 1, 0, 0],
  ]
  const end: Frame = [
    [0, 0, 1, 0],
    [0, 0, 0, 1],
  ]

  it('returns the start frame at t = 0', () => {
    const frame = interpolateFrame(start, end, 0)

    expect(frame[0][0]).toBeCloseTo(1, 9)
    expect(frame[1][1]).toBeCloseTo(1, 9)
  })

  it('returns the end frame at t = 1', () => {
    const frame = interpolateFrame(start, end, 1)

    expect(frame[0][2]).toBeCloseTo(1, 9)
    expect(frame[1][3]).toBeCloseTo(1, 9)
  })

  it('stays orthonormal at every step', () => {
    for (const t of [0.1, 0.25, 0.5, 0.9]) {
      expectOrthonormal(interpolateFrame(start, end, t))
    }
  })
})

describe('projectPoints', () => {
  it('projects each row onto the two frame vectors', () => {
    const frame: Frame = [
      [1, 0, 0],
      [0, 1, 0],
    ]
    const rows = [
      [2, 3, 9],
      [-1, 4, 5],
    ]

    const projected = projectPoints(rows, frame)

    expect(projected).toEqual([
      [2, 3],
      [-1, 4],
    ])
  })
})

describe('advanceTour', () => {
  it('moves the current frame toward the target as time passes', () => {
    const random = createSeededRandom(3)
    const tour = createTour(4, random)

    const later = advanceTour(tour, 0.1, random)

    expect(later.progress).toBeGreaterThan(tour.progress)
    expectOrthonormal(later.current)
  })

  it('picks a new target once the current one is reached', () => {
    const random = createSeededRandom(5)
    const tour = createTour(4, random)
    const firstTarget = tour.target

    const finished = advanceTour(tour, 1, random)

    expect(finished.progress).toBe(0)
    expect(finished.target).not.toEqual(firstTarget)
  })

  it('moves at a steady pace: one step covers the same share of the move at every point', () => {
    const random = createSeededRandom(9)
    const tour = createTour(4, random)

    const stepped = advanceTour(tour, 0.25, random)

    // Linear progress: a quarter of the move gives a quarter of the interpolation
    const expected = interpolateFrame(tour.segmentStart, tour.target, 0.25)
    expect(stepped.current[0][0]).toBeCloseTo(expected[0][0], 9)
    expect(stepped.current[1][2]).toBeCloseTo(expected[1][2], 9)
  })
})

describe('stepForElapsed', () => {
  const SPEED_PER_FRAME = 0.01
  const FRAME_60_HZ_MS = 1000 / 60

  it('gives the speed per frame at 60 frames per second', () => {
    expect(stepForElapsed(SPEED_PER_FRAME, FRAME_60_HZ_MS)).toBeCloseTo(SPEED_PER_FRAME, 9)
  })

  it('moves half as far per frame at 120 frames per second, so the pace is the same', () => {
    expect(stepForElapsed(SPEED_PER_FRAME, FRAME_60_HZ_MS / 2)).toBeCloseTo(SPEED_PER_FRAME / 2, 9)
  })

  it('caps a long gap (a hidden tab) so the tour does not jump', () => {
    const capped = stepForElapsed(SPEED_PER_FRAME, 5000)

    expect(capped).toBeCloseTo(stepForElapsed(SPEED_PER_FRAME, 100), 9)
  })

  it('gives no movement for no elapsed time', () => {
    expect(stepForElapsed(SPEED_PER_FRAME, 0)).toBe(0)
  })
})

describe('rewindTour', () => {
  it('retraces the frame it just came from, exactly', () => {
    const random = createSeededRandom(11)
    const start = createTour(4, random)
    const moved = advanceTour(advanceTour(start, 0.4, random), 0.3, random)

    const back = rewindTour(moved, 0.3)

    expect(back.progress).toBeCloseTo(0.4, 9)
    expect(back.current[0][0]).toBeCloseTo(
      interpolateFrame(start.segmentStart, start.target, 0.4)[0][0],
      9
    )
  })

  it('crosses into the previous move once the current one is undone', () => {
    const random = createSeededRandom(13)
    const first = createTour(4, random)
    const finished = advanceTour(first, 1, random)
    const midway = advanceTour(finished, 0.5, random)

    const back = rewindTour(midway, 0.75)

    expect(back.history).toHaveLength(0)
    expectOrthonormal(back.current)
    expect(back.current[0][0]).toBeCloseTo(
      interpolateFrame(first.segmentStart, first.target, 0.75)[0][0],
      9
    )
  })

  it('stops at the first frame when there is nothing earlier to return to', () => {
    const random = createSeededRandom(17)
    const tour = createTour(4, random)

    const back = rewindTour(tour, 0.5)

    expect(back.progress).toBe(0)
    expect(back.current).toEqual(tour.segmentStart)
  })
})

describe('frameLoadings', () => {
  it('pairs each column name with its weight on each axis', () => {
    const frame: Frame = [
      [1, 0, 0],
      [0, 0.6, 0.8],
    ]

    expect(frameLoadings(frame, ['a', 'b', 'c'])).toEqual([
      { name: 'a', x: 1, y: 0 },
      { name: 'b', x: 0, y: 0.6 },
      { name: 'c', x: 0, y: 0.8 },
    ])
  })
})

describe('climbFrame', () => {
  it('returns a frame that scores at least as well as the start, and stays orthonormal', () => {
    const random = createSeededRandom(21)
    const rows = Array.from({ length: 200 }, () => [random() - 0.5, random() - 0.5, random() - 0.5, random() - 0.5])
    const score = (projected: [number, number][]) => projected.reduce((sum, [x, y]) => sum + x * x + y * y, 0)
    const start = randomFrame(4, random)

    const climbed = climbFrame(start, rows, score, random)

    expect(score(projectPoints(rows, climbed))).toBeGreaterThanOrEqual(score(projectPoints(rows, start)))
    expectOrthonormal(climbed)
  })
})

describe('advanceTour with a chooser', () => {
  it('uses the chooser for the next target when a move finishes', () => {
    const random = createSeededRandom(23)
    const tour = createTour(4, random)
    const chosen: Frame = [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
    ]

    const finished = advanceTour(tour, 1, random, () => chosen)

    expect(finished.target).toEqual(chosen)
  })
})
