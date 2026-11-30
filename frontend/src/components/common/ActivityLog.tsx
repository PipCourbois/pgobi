/**
 * ActivityLog Component
 *
 * Lists logged user actions, newest first, with the time of each one.
 * Updates as events are logged, because it reads the activity store directly.
 *
 * Usage:
 *   <ActivityLog />
 */

import { useMemo } from 'react'
import { useActivityStore } from '../../stores/activityStore'
import { describeEvent } from '../../lib/activityFormat'

export function ActivityLog() {
  const events = useActivityStore((state) => state.events)
  const clearLog = useActivityStore((state) => state.clearLog)

  const newestFirst = useMemo(() => [...events].reverse(), [events])

  const handleClear = () => {
    if (window.confirm('Clear the activity log? This cannot be undone.')) {
      clearLog()
    }
  }

  return (
    <section className="bg-white rounded-lg shadow p-4">
      <div className="flex justify-between items-center mb-3">
        <h2 className="text-2xl font-bold text-gray-900">Activity Log</h2>
        <button
          type="button"
          onClick={handleClear}
          disabled={events.length === 0}
          className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-50"
        >
          Clear log
        </button>
      </div>

      {events.length === 0 ? (
        <p className="text-sm text-gray-600">No activity yet.</p>
      ) : (
        <ol className="max-h-96 overflow-y-auto divide-y divide-gray-200">
          {newestFirst.map((event) => (
            <li key={event.id} className="py-2 flex justify-between gap-4 text-sm">
              <span className="text-gray-900">{describeEvent(event)}</span>
              <time
                dateTime={new Date(event.timestamp).toISOString()}
                className="text-gray-500 whitespace-nowrap"
              >
                {new Date(event.timestamp).toLocaleTimeString()}
              </time>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
