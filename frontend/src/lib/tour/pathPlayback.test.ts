import { describe, it, expect } from 'vitest'
import { appendPathSample, frameAtPlayhead, MAX_PATH_SAMPLES, pathSeconds } from './pathPlayback'
import type { Frame } from './grandTour'

const frameA: Frame = [[1, 0], [0, 1]]
const frameB: Frame = [[0, 1], [1, 0]]
const frameC: Frame = [[1, 0], [0, -1]]

describe('pathSeconds', () => {
  it('converts samples at 10 per second into seconds', () => {
    expect(pathSeconds(10)).toBeCloseTo(1, 9)
  })
})

describe('appendPathSample', () => {
  it('adds the frame and reports when the path is full', () => {
    const almostFull = Array.from({ length: MAX_PATH_SAMPLES - 1 }, () => frameA)

    expect(appendPathSample([], frameA).path).toEqual([frameA])
    expect(appendPathSample(almostFull, frameB).full).toBe(true)
    expect(appendPathSample([frameA], frameB).full).toBe(false)
  })
})

describe('frameAtPlayhead', () => {
  it('has nothing to show for an empty path', () => {
    expect(frameAtPlayhead([], 0)).toEqual({ frame: null, finished: true })
  })

  it('shows the frame recorded for the playback time', () => {
    const path = [frameA, frameB, frameC]

    expect(frameAtPlayhead(path, 0)).toEqual({ frame: frameA, finished: false })
    expect(frameAtPlayhead(path, 250)).toEqual({ frame: frameC, finished: false })
  })

  it('stops on the last frame once playback passes the end', () => {
    expect(frameAtPlayhead([frameA, frameB], 10_000)).toEqual({ frame: frameB, finished: true })
  })
})
