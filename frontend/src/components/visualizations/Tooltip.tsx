/**
 * Tooltip Component
 *
 * Displays data point details on hover in visualizations.
 * Shows all column values for the hovered point.
 *
 * Usage:
 *   <Tooltip data={rowData} position={{ x, y }} />
 */

import { useEffect, useRef } from 'react'

interface TooltipProps {
  /**
   * Row data to display (all columns)
   */
  data: Record<string, string | number>

  /**
   * Position on screen (usually mouse coordinates)
   */
  position: { x: number; y: number }

  /**
   * Index of the data point (for display)
   */
  index?: number
}

export function Tooltip({ data, position, index }: TooltipProps) {
  const tooltipRef = useRef<HTMLDivElement>(null)

  // Adjust position to keep tooltip within viewport
  useEffect(() => {
    if (!tooltipRef.current) return

    const tooltip = tooltipRef.current
    const rect = tooltip.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight

    let adjustedX = position.x
    let adjustedY = position.y

    // Keep tooltip within horizontal bounds
    if (rect.right > viewportWidth) {
      adjustedX = position.x - rect.width - 10
    }

    // Keep tooltip within vertical bounds
    if (rect.bottom > viewportHeight) {
      adjustedY = position.y - rect.height - 10
    }

    tooltip.style.left = `${adjustedX}px`
    tooltip.style.top = `${adjustedY}px`
  }, [position])

  const entries = Object.entries(data)

  return (
    <div
      ref={tooltipRef}
      className="fixed z-50 pointer-events-none"
      style={{
        left: `${position.x + 10}px`,
        top: `${position.y + 10}px`,
      }}
    >
      <div className="bg-gray-900 text-white rounded-lg shadow-xl p-3 max-w-xs">
        {/* Header with index if provided */}
        {index !== undefined && (
          <div className="text-xs text-gray-400 mb-2 pb-2 border-b border-gray-700">
            Point #{index}
          </div>
        )}

        {/* Column values */}
        <div className="space-y-1">
          {entries.map(([key, value]) => (
            <div key={key} className="flex justify-between gap-4 text-sm">
              <span className="text-gray-400 font-medium">{key}:</span>
              <span className="text-white font-mono">
                {typeof value === 'number'
                  ? value.toLocaleString(undefined, { maximumFractionDigits: 4 })
                  : value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
