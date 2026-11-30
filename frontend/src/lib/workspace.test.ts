import { describe, it, expect } from 'vitest'
import {
  createWorkspace,
  addPage,
  renamePage,
  deletePage,
  addPanel,
  removePanel,
  movePanel,
  updatePanelSettings,
  type Workspace,
} from './workspace'

describe('createWorkspace', () => {
  it('starts with one empty page that is active', () => {
    const workspace = createWorkspace()

    expect(workspace.pages).toHaveLength(1)
    expect(workspace.pages[0].panels).toEqual([])
    expect(workspace.activePageId).toBe(workspace.pages[0].id)
  })
})

describe('pages', () => {
  it('adds a page and makes it active', () => {
    const workspace = addPage(createWorkspace(), 'Compare')

    expect(workspace.pages).toHaveLength(2)
    expect(workspace.pages[1].name).toBe('Compare')
    expect(workspace.activePageId).toBe(workspace.pages[1].id)
  })

  it('renames a page', () => {
    const start = createWorkspace()

    const workspace = renamePage(start, start.pages[0].id, 'Overview')

    expect(workspace.pages[0].name).toBe('Overview')
  })

  it('deletes a page and moves the active page to a remaining one', () => {
    const start = addPage(createWorkspace(), 'Compare')
    const deletedId = start.activePageId

    const workspace = deletePage(start, deletedId)

    expect(workspace.pages.map((page) => page.id)).not.toContain(deletedId)
    expect(workspace.pages.map((page) => page.id)).toContain(workspace.activePageId)
  })

  it('never deletes the last page', () => {
    const start = createWorkspace()

    const workspace = deletePage(start, start.pages[0].id)

    expect(workspace.pages).toHaveLength(1)
  })
})

describe('panels', () => {
  it('adds a panel to the given page with a position and size', () => {
    const start = createWorkspace()

    const workspace = addPanel(start, start.pages[0].id, {
      kind: 'scatterplot',
      x: 0,
      y: 0,
      w: 6,
      h: 4,
    })

    const panel = workspace.pages[0].panels[0]
    expect(workspace.pages[0].panels).toHaveLength(1)
    expect(panel.kind).toBe('scatterplot')
    expect(panel.w).toBe(6)
    expect(panel.settings).toEqual({})
  })

  it('removes a panel', () => {
    const start = createWorkspace()
    const withPanel = addPanel(start, start.pages[0].id, { kind: 'pca', x: 0, y: 0, w: 4, h: 4 })
    const panelId = withPanel.pages[0].panels[0].id

    const workspace = removePanel(withPanel, withPanel.pages[0].id, panelId)

    expect(workspace.pages[0].panels).toHaveLength(0)
  })

  it('moves and resizes a panel without changing its settings', () => {
    const start = createWorkspace()
    const withPanel = addPanel(start, start.pages[0].id, { kind: 'umap', x: 0, y: 0, w: 4, h: 4 })
    const pageId = withPanel.pages[0].id
    const panelId = withPanel.pages[0].panels[0].id
    const withSettings = updatePanelSettings(withPanel, pageId, panelId, { nNeighbors: 15 })

    const workspace = movePanel(withSettings, pageId, panelId, { x: 2, y: 1, w: 8, h: 6 })

    const panel = workspace.pages[0].panels[0]
    expect(panel).toMatchObject({ x: 2, y: 1, w: 8, h: 6 })
    expect(panel.settings).toEqual({ nNeighbors: 15 })
  })

  it("keeps each panel's settings separate from the others", () => {
    const start = createWorkspace()
    const pageId = start.pages[0].id
    const first = addPanel(start, pageId, { kind: 'scatterplot', x: 0, y: 0, w: 6, h: 4 })
    const second = addPanel(first, pageId, { kind: 'scatterplot', x: 6, y: 0, w: 6, h: 4 })
    const [firstId, secondId] = second.pages[0].panels.map((panel) => panel.id)

    const workspace: Workspace = updatePanelSettings(second, pageId, firstId, { xAxis: 'temperature' })

    expect(workspace.pages[0].panels.find((panel) => panel.id === firstId)?.settings).toEqual({
      xAxis: 'temperature',
    })
    expect(workspace.pages[0].panels.find((panel) => panel.id === secondId)?.settings).toEqual({})
  })
})
