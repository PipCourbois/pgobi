/**
 * PanelCard Component
 *
 * One free-form panel on a workspace page: a header (drag handle, plot name,
 * export and remove buttons) above the plot itself. The panel's own settings
 * (axes, dimensions) are read from the panel and written back through onSettingsChange.
 */

import { useMemo, useRef } from 'react'
import type { Panel, PlotKind } from '../../lib/workspace'
import { PLOT_LABELS } from '../../lib/plotKinds'
import { panelAxes, panelDimensions } from '../../lib/panelSettings'
import { MAX_MATRIX_DIMENSIONS, limitDimensions } from '../../lib/dimensionSuggestion'
import { parseSavedViews } from '../../lib/tour/savedViews'
import { histogramSettingsOf } from '../../lib/distribution'
import { Histogram } from '../visualizations/Histogram'
import { DensityPlot } from '../visualizations/DensityPlot'
import { BoxPlot } from '../visualizations/BoxPlot'
import { ViolinPlot } from '../visualizations/ViolinPlot'
import { SmallMultiples } from '../visualizations/SmallMultiples'
import { CorrelationMatrix } from '../visualizations/CorrelationMatrix'
import { BarChart } from '../visualizations/BarChart'
import { MosaicPlot } from '../visualizations/MosaicPlot'
import { useCategoricalColumns } from '../../hooks/useCategoricalColumns'
import { pickCategoricalColumn } from '../../lib/categorical'
import { BrushModeSelector } from '../visualizations/BrushModeSelector'
import { DEFAULT_MULTIPLE_COLUMNS, MAX_MULTIPLE_COLUMNS, multipleShapeOf } from '../../lib/smallMultiples'
import { densitySettingsOf } from '../../lib/density'
import {
  PROJECTION_METHODS,
  PROJECTION_METHOD_LABELS,
  projectionMethodOf,
  type ProjectionMethod,
} from '../../lib/projectionMethod'
import { useVisualizationStore } from '../../stores/visualizationStore'
import { useDatasetStore } from '../../stores/datasetStore'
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

/**
 * The columns a new panel starts with: the first few for SPLOM, the first ten for parallel
 * coordinates, the first twelve for small multiples, and every numeric column otherwise
 */
function defaultDimensionsFor(kind: PlotKind, numericColumns: string[]): string[] {
  if (kind === 'splom') return numericColumns.slice(0, SPLOM_DEFAULT_DIMENSIONS)
  if (kind === 'parallel') return limitDimensions(numericColumns)
  if (kind === 'multiples') return limitDimensions(numericColumns, DEFAULT_MULTIPLE_COLUMNS)
  return numericColumns
}

/** How many columns a panel may show, or null for no limit */
function columnCapFor(kind: PlotKind): number | null {
  if (kind === 'splom' || kind === 'parallel') return MAX_MATRIX_DIMENSIONS
  if (kind === 'multiples' || kind === 'correlation') return MAX_MULTIPLE_COLUMNS
  return null
}

type SettingsChange = (settings: Record<string, unknown>) => void

interface PanelCardProps {
  panel: Panel
  numericColumns: string[]
  onSettingsChange: SettingsChange
  onRemove: () => void
}

interface PlotBodyProps {
  panel: Panel
  numericColumns: string[]
  onSettingsChange: SettingsChange
}

/**
 * Each panel reads its own axes and dimensions from its settings. A new panel
 * starts from the global axes, and from the first columns for SPLOM or all columns for the others.
 */
function PlotBody({ panel, numericColumns, onSettingsChange }: PlotBodyProps) {
  const categoricalColumns = useCategoricalColumns()
  const globalXAxis = useVisualizationStore((state) => state.xAxis)
  const globalYAxis = useVisualizationStore((state) => state.yAxis)

  // A scatterplot axis can also be a text column (drawn by category)
  const axes = panelAxes(
    panel.settings,
    { xAxis: globalXAxis, yAxis: globalYAxis },
    [...numericColumns, ...categoricalColumns]
  )
  // Memoized: the tour and the embedding plots restart or redraw when this array's identity changes
  const storedDimensions = useMemo(
    () => panelDimensions(panel.settings, defaultDimensionsFor(panel.kind, numericColumns), numericColumns),
    [panel.settings, panel.kind, numericColumns]
  )
  const savedViews = useMemo(() => parseSavedViews(panel.settings.views), [panel.settings.views])
  const cap = columnCapFor(panel.kind)
  // Capped plots show at most the limit; any extra saved columns stay in settings but are not drawn
  const dimensions = useMemo(
    () => (cap === null ? storedDimensions : limitDimensions(storedDimensions, cap)),
    [cap, storedDimensions]
  )
  const hiddenCount = storedDimensions.length - dimensions.length
  // PCA, t-SNE and UMAP run on the server, which only has the uploaded columns
  const metadata = useDatasetStore((state) => state.metadata)
  const serverDimensions = useMemo(
    () => dimensions.filter((column) => metadata?.columns.includes(column)),
    [dimensions, metadata]
  )
  const transformedSkipped = serverDimensions.length < dimensions.length
  const transformNote = transformedSkipped ? (
    <p className="text-xs text-gray-600 mb-2">Transformed columns are not used by server-computed projections.</p>
  ) : null
  const handleDimensionsChange = (next: string[]) => onSettingsChange({ dimensions: next })
  const dimensionControls = (
    <ParallelCoordinatesControls
      selectedDimensions={dimensions}
      onDimensionsChange={handleDimensionsChange}
      maxSelected={cap ?? undefined}
      hiddenCount={hiddenCount}
    />
  )

  switch (panel.kind) {
    case 'scatterplot':
      return (
        <>
          <ScatterplotControls
            xAxis={axes.xAxis}
            yAxis={axes.yAxis}
            onXAxisChange={(column) => onSettingsChange({ xAxis: column })}
            onYAxisChange={(column) => onSettingsChange({ yAxis: column })}
          />
          <BrushModeSelector />
          <Scatterplot xAxis={axes.xAxis} yAxis={axes.yAxis} />
        </>
      )
    case 'parallel':
      return (
        <>
          {dimensionControls}
          <ParallelCoordinates dimensions={dimensions} />
        </>
      )
    case 'splom':
      return (
        <>
          {dimensionControls}
          <SPLOM dimensions={dimensions} />
        </>
      )
    case 'pca':
      return (
        <>
          {dimensionControls}
          {transformNote}
          <PcaPlot dimensions={serverDimensions} />
        </>
      )
    case 'tsne':
      return (
        <>
          {dimensionControls}
          {transformNote}
          <TsneView dimensions={serverDimensions} />
        </>
      )
    case 'umap':
      return (
        <>
          {dimensionControls}
          {transformNote}
          <UmapView dimensions={serverDimensions} />
        </>
      )
    case 'projection': {
      const method = projectionMethodOf(panel.settings)
      return (
        <>
          {dimensionControls}
          <label className="flex items-center gap-2 text-sm mb-3">
            Method
            <select
              value={method}
              onChange={(event) => onSettingsChange({ method: event.target.value })}
              className="border border-gray-300 rounded px-2 py-1"
            >
              {PROJECTION_METHODS.map((option) => (
                <option key={option} value={option}>
                  {PROJECTION_METHOD_LABELS[option]}
                </option>
              ))}
            </select>
          </label>
          {transformNote}
          <ProjectionView method={method} dimensions={serverDimensions} />
        </>
      )
    }
    case 'histogram': {
      const histogramSettings = histogramSettingsOf(panel.settings, numericColumns)
      return (
        <Histogram
          column={histogramSettings.column}
          bins={histogramSettings.bins}
          numericColumns={numericColumns}
          onColumnChange={(column) => onSettingsChange({ column })}
          onBinsChange={(bins) => onSettingsChange({ bins })}
        />
      )
    }
    case 'density': {
      const densitySettings = densitySettingsOf(panel.settings, numericColumns)
      return (
        <DensityPlot
          column={densitySettings.column}
          bandwidthFactor={densitySettings.bandwidthFactor}
          numericColumns={numericColumns}
          onColumnChange={(column) => onSettingsChange({ column })}
          onBandwidthFactorChange={(bandwidthFactor) => onSettingsChange({ bandwidthFactor })}
        />
      )
    }
    case 'box':
      return (
        <>
          {dimensionControls}
          <BoxPlot dimensions={dimensions} />
        </>
      )
    case 'violin':
      return (
        <>
          {dimensionControls}
          <ViolinPlot dimensions={dimensions} />
        </>
      )
    case 'correlation':
      return (
        <>
          {dimensionControls}
          <CorrelationMatrix dimensions={dimensions} />
        </>
      )
    case 'multiples': {
      const histogramSettings = histogramSettingsOf(panel.settings, numericColumns)
      const densitySettings = densitySettingsOf(panel.settings, numericColumns)
      return (
        <>
          {dimensionControls}
          <SmallMultiples
            dimensions={dimensions}
            shape={multipleShapeOf(panel.settings)}
            bins={histogramSettings.bins}
            bandwidthFactor={densitySettings.bandwidthFactor}
            onShapeChange={(shape) => onSettingsChange({ shape })}
            onBinsChange={(bins) => onSettingsChange({ bins })}
            onBandwidthChange={(bandwidthFactor) => onSettingsChange({ bandwidthFactor })}
          />
        </>
      )
    }
    case 'bar':
      return (
        <BarChart
          column={pickCategoricalColumn(panel.settings.column, categoricalColumns)}
          categoricalColumns={categoricalColumns}
          onColumnChange={(column) => onSettingsChange({ column })}
        />
      )
    case 'mosaic': {
      // The second column defaults to a different text column from the first, when there is one
      const columnA = pickCategoricalColumn(panel.settings.columnA, categoricalColumns)
      const otherColumns = categoricalColumns.filter((column) => column !== columnA)
      return (
        <MosaicPlot
          columnA={columnA}
          columnB={pickCategoricalColumn(panel.settings.columnB, otherColumns.length > 0 ? otherColumns : categoricalColumns)}
          categoricalColumns={categoricalColumns}
          onColumnAChange={(columnA) => onSettingsChange({ columnA })}
          onColumnBChange={(columnB) => onSettingsChange({ columnB })}
        />
      )
    }
    case 'tour':
      return (
        <>
          {dimensionControls}
          <TourPlot
            dimensions={dimensions}
            views={savedViews}
            onViewsChange={(next) => onSettingsChange({ views: next })}
          />
        </>
      )
  }
}

/** The projection view for the chosen method, all taking the same dimensions */
function ProjectionView({ method, dimensions }: { method: ProjectionMethod; dimensions: string[] }) {
  switch (method) {
    case 'pca':
      return <PcaPlot dimensions={dimensions} />
    case 'tsne':
      return <TsneView dimensions={dimensions} />
    case 'umap':
      return <UmapView dimensions={dimensions} />
  }
}

export function PanelCard({ panel, numericColumns, onSettingsChange, onRemove }: PanelCardProps) {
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
      <div ref={bodyRef} className="flex-1 min-h-0 overflow-auto p-3 flex flex-col [scrollbar-gutter:stable]">
        <PlotBody panel={panel} numericColumns={numericColumns} onSettingsChange={onSettingsChange} />
      </div>
    </div>
  )
}
