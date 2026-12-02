/**
 * Workspace model: pages of free-form panels
 *
 * Every function returns a new workspace and never changes the one it was given.
 * Each panel holds one plot and its own settings (axes, dimensions, options).
 * Brushing and encodings are shared across panels, so they are not stored here.
 */

export type PlotKind =
  | 'scatterplot'
  | 'parallel'
  | 'splom'
  | 'pca'
  | 'tsne'
  | 'umap'
  | 'tour'
  | 'projection'
  | 'histogram'
  | 'density'
  | 'box'
  | 'violin'
  | 'multiples'
  | 'correlation'
  | 'bar'
  | 'mosaic'

export interface PanelLayout {
  x: number
  y: number
  w: number
  h: number
}

export interface Panel extends PanelLayout {
  id: string
  kind: PlotKind
  settings: Record<string, unknown>
}

export interface Page {
  id: string
  name: string
  panels: Panel[]
}

export interface Workspace {
  pages: Page[]
  activePageId: string
}

export type NewPanel = PanelLayout & { kind: PlotKind }

const DEFAULT_PAGE_NAME = 'Page 1'

function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function newPage(name: string): Page {
  return { id: createId(), name, panels: [] }
}

function mapPage(workspace: Workspace, pageId: string, change: (page: Page) => Page): Workspace {
  return {
    ...workspace,
    pages: workspace.pages.map((page) => (page.id === pageId ? change(page) : page)),
  }
}

function mapPanel(page: Page, panelId: string, change: (panel: Panel) => Panel): Page {
  return {
    ...page,
    panels: page.panels.map((panel) => (panel.id === panelId ? change(panel) : panel)),
  }
}

export function createWorkspace(): Workspace {
  const page = newPage(DEFAULT_PAGE_NAME)
  return { pages: [page], activePageId: page.id }
}

export function addPage(workspace: Workspace, name: string): Workspace {
  const page = newPage(name)
  return { pages: [...workspace.pages, page], activePageId: page.id }
}

export function renamePage(workspace: Workspace, pageId: string, name: string): Workspace {
  return mapPage(workspace, pageId, (page) => ({ ...page, name }))
}

export function setActivePage(workspace: Workspace, pageId: string): Workspace {
  return { ...workspace, activePageId: pageId }
}

/** Deletes a page. The last remaining page is never deleted. */
export function deletePage(workspace: Workspace, pageId: string): Workspace {
  if (workspace.pages.length <= 1) return workspace

  const pages = workspace.pages.filter((page) => page.id !== pageId)
  const activePageId =
    workspace.activePageId === pageId ? pages[0].id : workspace.activePageId

  return { pages, activePageId }
}

export function addPanel(workspace: Workspace, pageId: string, panel: NewPanel): Workspace {
  return mapPage(workspace, pageId, (page) => ({
    ...page,
    panels: [...page.panels, { ...panel, id: createId(), settings: {} }],
  }))
}

export function removePanel(workspace: Workspace, pageId: string, panelId: string): Workspace {
  return mapPage(workspace, pageId, (page) => ({
    ...page,
    panels: page.panels.filter((panel) => panel.id !== panelId),
  }))
}

/** Move or resize a panel. Its settings are kept. */
export function movePanel(
  workspace: Workspace,
  pageId: string,
  panelId: string,
  layout: PanelLayout
): Workspace {
  return mapPage(workspace, pageId, (page) =>
    mapPanel(page, panelId, (panel) => ({ ...panel, ...layout }))
  )
}

/** Merge new settings into a panel's existing settings. Other panels are not touched. */
export function updatePanelSettings(
  workspace: Workspace,
  pageId: string,
  panelId: string,
  settings: Record<string, unknown>
): Workspace {
  return mapPage(workspace, pageId, (page) =>
    mapPanel(page, panelId, (panel) => ({
      ...panel,
      settings: { ...panel.settings, ...settings },
    }))
  )
}
