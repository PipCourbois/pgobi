/**
 * PanelCard Component
 *
 * One free-form panel on a workspace page: a header (drag handle, plot name,
 * export and remove buttons) above the plot itself.
 */

import { useRef, useState } from 'react'
import type { Panel, PlotKind } from '../../lib/workspace'
import { PLOT_LABELS } from '../../lib/plotKinds'
import { ExportButtons } from '../common/ExportButtons'
import { Scatterplot } from '../visualizations/Scatterplot'
import { ScatterplotControls } from '../visualizations/ScatterplotControls'
import { ParallelCoordinates } from '../visualizations/ParallelCoordinates'
import { ParallelCoordinatesControls } from '../visualizations/ParallelCoordinatesControls'
import { SPLOM } from '../visualizations/SPLOM'
import { PcaPlot } from '../visualizations/PcaPlot'
import { TsneView } from '../visualizations/TsneView'
import { UmapView } from '../visualizations/UmapView'
import { TourPlot } from '../visualizations/TourPlot'

const SPLOM_DEFAULT_DIMENSIONS = 4

interface PanelCardProps {
  panel: Panel
  numericColumns: string[]
  onRemove: () => void
}

interface PlotBodyProps {
  kind: PlotKind
  numericColumns: string[]
}

/** Parallel coordinates and SPLOM choose their own columns; other plots use all numeric columns */
function PlotBody({ kind, numericColumns }: PlotBodyProps) {
  const [selected, setSelected] = useState<string[]>(() =>
    kind === 'splom' ? numericColumns.slice(0, SPLOM_DEFAULT_DIMENSIONS) : numericColumns
  )

  switch (kind) {
    case 'scatterplot':
      return (
        <>
          <ScatterplotControls />
          <Scatterplot />
        </>
      )
    case 'parallel':
      return (
        <>
          <ParallelCoordinatesControls selectedDimensions={selected} onDimensionsChange={setSelected} />
          <ParallelCoordinates dimensions={selected} />
        </>
      )
    case 'splom':
      return (
        <>
          <ParallelCoordinatesControls selectedDimensions={selected} onDimensionsChange={setSelected} />
          <SPLOM dimensions={selected} />
        </>
      )
    case 'pca':
      return <PcaPlot dimensions={numericColumns} />
    case 'tsne':
      return <TsneView dimensions={numericColumns} />
    case 'umap':
      return <UmapView dimensions={numericColumns} />
    case 'tour':
      return <TourPlot dimensions={numericColumns} />
  }
}

export function PanelCard({ panel, numericColumns, onRemove }: PanelCardProps) {
  const bodyRef = useRef<HTMLDivElement>(null)

  return (
    <div className="h-full flex flex-col bg-white rounded-lg shadow overflow-hidden">
      <div className="panel-drag-handle flex flex-wrap justify-between items-center gap-2 px-3 py-2 border-b border-gray-200 bg-gray-50 cursor-move">
        <span className="text-sm font-medium text-gray-900">{PLOT_LABELS[panel.kind]}</span>
        <div className="flex items-center gap-2">
          <ExportButtons containerRef={bodyRef} plotName={panel.kind} />
          <button
            type="button"
            onClick={onRemove}
            className="px-2 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100"
          >
            Remove
          </button>
        </div>
      </div>
      <div ref={bodyRef} className="flex-1 overflow-auto p-3">
        <PlotBody kind={panel.kind} numericColumns={numericColumns} />
      </div>
    </div>
  )
}
