/**
 * Saved tour views: a projection frame the user chose to keep, with the columns it was
 * computed from. A frame only means something for the same columns in the same order,
 * so a view can be shown only when the panel's columns still match.
 */

import type { Frame } from './grandTour'
import type { TourIndex } from './indices'

export interface SavedView {
  name: string
  dimensions: string[]
  frame: Frame
  index: TourIndex
  score: number | null
}

const INDEX_NAMES: TourIndex[] = ['holes', 'centralMass', 'lda']

function isFrame(value: unknown): value is Frame {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((vector) => Array.isArray(vector) && vector.every((n) => typeof n === 'number'))
  )
}

function isSavedView(value: unknown): value is SavedView {
  if (typeof value !== 'object' || value === null) return false
  const view = value as Record<string, unknown>
  return (
    typeof view.name === 'string' &&
    Array.isArray(view.dimensions) &&
    view.dimensions.every((column) => typeof column === 'string') &&
    isFrame(view.frame) &&
    typeof view.index === 'string' &&
    INDEX_NAMES.includes(view.index as TourIndex) &&
    (view.score === null || typeof view.score === 'number')
  )
}

/** The views stored in a panel's settings. Anything malformed is dropped rather than shown. */
export function parseSavedViews(stored: unknown): SavedView[] {
  if (!Array.isArray(stored)) return []
  return stored.filter(isSavedView)
}

/** The name for the next view: one more than the highest "View n" already used, so names stay unique after deletions */
export function nextViewName(views: SavedView[]): string {
  const used = views.map((view) => Number(/^View (\d+)$/.exec(view.name)?.[1] ?? 0))
  return `View ${Math.max(0, ...used) + 1}`
}

/** A view can be shown only when the columns are the same, in the same order */
export function viewMatches(view: SavedView, dimensions: string[]): boolean {
  return (
    view.dimensions.length === dimensions.length &&
    view.dimensions.every((column, i) => column === dimensions[i])
  )
}
