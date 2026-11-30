/**
 * ResetAllButton
 *
 * Clears everything the app saves in this browser. Before clearing, it offers to
 * export the activity log, since the reset removes it. Both steps ask for confirmation.
 */

import { useActivityStore } from '../../stores/activityStore'
import { resetAllState } from '../../lib/resetAll'

interface ResetAllButtonProps {
  onExportLog: () => void
}

export function ResetAllButton({ onExportLog }: ResetAllButtonProps) {
  const eventCount = useActivityStore((state) => state.events.length)

  const handleClick = () => {
    if (
      eventCount > 0 &&
      window.confirm(
        `Export the activity log (${eventCount} event${eventCount === 1 ? '' : 's'}) before resetting? Reset removes it.`
      )
    ) {
      onExportLog()
    }

    if (
      window.confirm(
        'Reset all? This clears the loaded dataset, plots, layout, brushes, encodings and the activity log in this browser. The uploaded file stays on the server.'
      )
    ) {
      resetAllState()
    }
  }

  return (
    <button
      onClick={handleClick}
      className="px-4 py-2 border border-red-300 text-red-700 rounded hover:bg-red-50 transition-colors"
    >
      Reset all
    </button>
  )
}
