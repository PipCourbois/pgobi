/**
 * BrushModeSelector
 *
 * Chooses the scatterplot's selection shape (rectangle, lasso or polygon) and whether a
 * selection adds to the brushed rows or removes from them. Polygon: click to place corners,
 * double-click to close, Escape to cancel. Lasso: drag freehand and release to close.
 * Angle: press at the origin, drag to sweep a wedge, release to select.
 */

import { useVisualizationStore } from '../../stores/visualizationStore'
import type { BrushCombine, BrushShape } from '../../lib/brushModes'

const SHAPES: { value: BrushShape; label: string }[] = [
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'lasso', label: 'Lasso' },
  { value: 'polygon', label: 'Polygon' },
  { value: 'angle', label: 'Angle' },
]

const COMBINES: { value: BrushCombine; label: string }[] = [
  { value: 'add', label: 'Add' },
  { value: 'remove', label: 'Remove' },
]

function ChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`px-3 py-1 border border-gray-300 rounded text-sm ${value === option.value ? 'bg-gray-200' : 'hover:bg-gray-100'}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function BrushModeSelector() {
  const brushShape = useVisualizationStore((state) => state.brushShape)
  const brushCombine = useVisualizationStore((state) => state.brushCombine)
  const setBrushShape = useVisualizationStore((state) => state.setBrushShape)
  const setBrushCombine = useVisualizationStore((state) => state.setBrushCombine)

  return (
    <div className="flex flex-wrap items-center gap-3 mb-2">
      <ChoiceGroup label="Selection shape" options={SHAPES} value={brushShape} onChange={setBrushShape} />
      <ChoiceGroup label="Selection mode" options={COMBINES} value={brushCombine} onChange={setBrushCombine} />
    </div>
  )
}
