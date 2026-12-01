/**
 * Tour path recording: the sequence of projection frames the live tour passed through,
 * sampled at a fixed interval so it can be played back at the same pace.
 */

import type { Frame } from './grandTour'

/** Time between recorded frames, in milliseconds (10 frames per second) */
export const SAMPLE_INTERVAL_MS = 100
/** Longest path kept: about three minutes */
export const MAX_PATH_SAMPLES = 1800

export function pathSeconds(samples: number): number {
  return (samples * SAMPLE_INTERVAL_MS) / 1000
}

/** Add a frame to a recorded path. `full` is true once the path reaches its maximum length. */
export function appendPathSample(path: Frame[], frame: Frame): { path: Frame[]; full: boolean } {
  const next = [...path, frame]
  return { path: next, full: next.length >= MAX_PATH_SAMPLES }
}

/** The frame to show at a playback time, and whether playback has passed the end of the path */
export function frameAtPlayhead(
  path: Frame[],
  elapsedMs: number
): { frame: Frame | null; finished: boolean } {
  if (path.length === 0) return { frame: null, finished: true }

  const sample = Math.floor(elapsedMs / SAMPLE_INTERVAL_MS)
  if (sample >= path.length) return { frame: path[path.length - 1], finished: true }
  return { frame: path[sample], finished: false }
}
