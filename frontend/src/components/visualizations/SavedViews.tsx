/**
 * SavedViews
 *
 * Saves the tour's current view, and lists saved views with Show and Delete.
 * A view can be shown only when the panel still has the same columns in the same order.
 */

import type { SavedView } from '../../lib/tour/savedViews'
import type { TourIndex } from '../../lib/tour/indices'

const INDEX_NAMES: Record<TourIndex, string> = { holes: 'Holes', centralMass: 'Central mass', lda: 'LDA' }

interface SavedViewsProps {
  views: SavedView[]
  canSave: boolean
  isShowable: (view: SavedView) => boolean
  onSave: () => void
  onShow: (view: SavedView) => void
  onDelete: (name: string) => void
}

export function SavedViews({ views, canSave, isShowable, onSave, onShow, onDelete }: SavedViewsProps) {
  return (
    <div className="mb-2 text-sm">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onSave}
          disabled={!canSave}
          className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-100 disabled:text-gray-400 disabled:hover:bg-white"
        >
          Save view
        </button>
        <span className="text-xs text-gray-500">{views.length} saved</span>
      </div>
      {views.length > 0 && (
        <ul className="mt-2 space-y-1">
          {views.map((view) => {
            const showable = isShowable(view)
            return (
              <li key={view.name} className="flex items-center gap-2">
                <span className="font-medium">{view.name}</span>
                <span className="text-xs text-gray-500">
                  {INDEX_NAMES[view.index]}
                  {view.score === null ? '' : ` ${view.score.toFixed(3)}`}
                </span>
                <button
                  type="button"
                  onClick={() => onShow(view)}
                  disabled={!showable}
                  title={showable ? undefined : 'The panel columns have changed since this view was saved'}
                  className="px-2 py-0.5 border border-gray-300 rounded hover:bg-gray-100 disabled:text-gray-400 disabled:hover:bg-white"
                >
                  Show
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(view.name)}
                  aria-label={`Delete ${view.name}`}
                  className="px-2 py-0.5 text-gray-600 hover:text-red-700"
                >
                  ×
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
