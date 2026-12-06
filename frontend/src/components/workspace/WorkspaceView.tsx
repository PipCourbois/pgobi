/**
 * WorkspaceView Component
 *
 * Pages across the top (tabs) and free-form panels on the active page.
 * Panels can be dragged and resized; their positions are saved in the workspace store.
 *
 * Usage:
 *   <WorkspaceView numericColumns={['temperature', 'humidity']} />
 */

import { useState } from 'react'
import GridLayout, { WidthProvider, type Layout } from 'react-grid-layout'
import 'react-grid-layout/css/styles.css'
import 'react-resizable/css/styles.css'
import { useWorkspaceStore } from '../../stores/workspaceStore'
import { pageIdFromSearch, pageSearch } from '../../lib/pageLink'
import type { Page, Panel, PlotKind } from '../../lib/workspace'
import { defaultPanelSize, PLOT_KINDS, PLOT_LABELS, STANDARD_LAYOUT } from '../../lib/plotKinds'
import { PanelCard } from './PanelCard'
import { EncodingBar } from './EncodingBar'
import { TransformPanel } from '../transforms/TransformPanel'
import { LabelBar } from '../labels/LabelBar'
import { PointInspector } from '../labels/PointInspector'

const ResponsiveGrid = WidthProvider(GridLayout)
const GRID_COLUMNS = 12
const ROW_HEIGHT = 30
const MIN_PANEL_W = 3
const MIN_PANEL_H = 6

interface WorkspaceViewProps {
  numericColumns: string[]
}

/** The first row below every existing panel, so a new panel does not overlap any of them */
function nextFreeRow(panels: Panel[]): number {
  return panels.reduce((bottom, panel) => Math.max(bottom, panel.y + panel.h), 0)
}

export function WorkspaceView({ numericColumns }: WorkspaceViewProps) {
  const workspace = useWorkspaceStore((state) => state.workspace)
  const { addPage, renamePage, deletePage, addPanel, removePanel, movePanel, updatePanelSettings } =
    useWorkspaceStore()
  const [newPlot, setNewPlot] = useState<PlotKind>('scatterplot')

  // Each browser tab shows the page named in its own address; the shared
  // active page is only the default for a tab that names no page
  const [tabPageId, setTabPageId] = useState<string | null>(() =>
    pageIdFromSearch(window.location.search)
  )
  const page: Page | undefined =
    workspace.pages.find((candidate) => candidate.id === tabPageId) ??
    workspace.pages.find((candidate) => candidate.id === workspace.activePageId) ??
    workspace.pages[0]

  if (!page) return null

  const showPage = (pageId: string) => {
    setTabPageId(pageId)
    window.history.replaceState(null, '', `${window.location.pathname}${pageSearch(pageId)}`)
  }

  const openInNewTab = () => {
    window.open(`${window.location.pathname}${pageSearch(page.id)}`, '_blank')
  }

  const handleAddPage = () => {
    const name = window.prompt('Name for the new page', `Page ${workspace.pages.length + 1}`)
    if (name && name.trim()) addPage(name.trim())
  }

  const handleRenamePage = () => {
    const name = window.prompt('Page name', page.name)
    if (name && name.trim()) renamePage(page.id, name.trim())
  }

  const handleDeletePage = () => {
    if (workspace.pages.length <= 1) return
    if (window.confirm(`Delete the page "${page.name}" and its plots?`)) deletePage(page.id)
  }

  const handleAddPlot = () => {
    addPanel(page.id, { kind: newPlot, x: 0, y: nextFreeRow(page.panels), ...defaultPanelSize(newPlot) })
  }

  const handleStandardLayout = () => {
    const top = nextFreeRow(page.panels)
    STANDARD_LAYOUT.forEach((panel) => addPanel(page.id, { ...panel, y: panel.y + top }))
  }

  const handleLayoutChange = (layout: Layout[]) => {
    for (const item of layout) {
      const panel = page.panels.find((candidate) => candidate.id === item.i)
      if (!panel) continue
      const changed =
        panel.x !== item.x || panel.y !== item.y || panel.w !== item.w || panel.h !== item.h
      if (changed) movePanel(page.id, panel.id, { x: item.x, y: item.y, w: item.w, h: item.h })
    }
  }

  const gridItems: Layout[] = page.panels.map((panel) => ({
    i: panel.id,
    x: panel.x,
    y: panel.y,
    w: panel.w,
    h: panel.h,
    minW: MIN_PANEL_W,
    minH: MIN_PANEL_H,
  }))

  return (
    <div className="space-y-4">
      {/* Page tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-2">
        {workspace.pages.map((candidate) => (
          <button
            key={candidate.id}
            type="button"
            onClick={() => showPage(candidate.id)}
            className={`px-3 py-1 rounded-t text-sm ${
              candidate.id === page.id
                ? 'bg-white border border-b-white border-gray-300 font-medium'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {candidate.name}
          </button>
        ))}
        <button type="button" onClick={handleAddPage} className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100">
          + Page
        </button>
        <button type="button" onClick={handleRenamePage} className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100">
          Rename
        </button>
        <button
          type="button"
          onClick={handleDeletePage}
          disabled={workspace.pages.length <= 1}
          className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-50"
        >
          Delete page
        </button>
        <button type="button" onClick={openInNewTab} className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100">
          Open in new tab
        </button>
      </div>

      {/* Shared encodings and brush style for every plot on the workspace */}
      <EncodingBar />

      {/* Variable transformations: new columns next to the originals */}
      <TransformPanel />

      {/* Point labels: a note on a point shows in every plot */}
      <LabelBar />

      {/* Add plots */}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select
          value={newPlot}
          onChange={(event) => setNewPlot(event.target.value as PlotKind)}
          className="border border-gray-300 rounded px-2 py-1"
        >
          {PLOT_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {PLOT_LABELS[kind]}
            </option>
          ))}
        </select>
        <button type="button" onClick={handleAddPlot} className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-100">
          Add plot
        </button>
        {page.panels.length === 0 && (
          <button type="button" onClick={handleStandardLayout} className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-100">
            Add standard layout
          </button>
        )}
        <span className="text-gray-500">Drag a panel by its header; drag its corner to resize.</span>
      </div>

      {/* Free-form panels */}
      {page.panels.length === 0 ? (
        <p className="text-gray-600">This page has no plots yet.</p>
      ) : (
        <ResponsiveGrid
          className="workspace-grid"
          layout={gridItems}
          cols={GRID_COLUMNS}
          rowHeight={ROW_HEIGHT}
          draggableHandle=".panel-drag-handle"
          draggableCancel="button, select, input"
          onLayoutChange={handleLayoutChange}
        >
          {page.panels.map((panel) => (
            <div key={panel.id}>
              <PanelCard
                panel={panel}
                numericColumns={numericColumns}
                onSettingsChange={(settings) => updatePanelSettings(page.id, panel.id, settings)}
                onRemove={() => removePanel(page.id, panel.id)}
              />
            </div>
          ))}
        </ResponsiveGrid>
      )}
      <PointInspector />
    </div>
  )
}
