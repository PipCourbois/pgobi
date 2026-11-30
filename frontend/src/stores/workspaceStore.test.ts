import { describe, it, expect, beforeEach } from 'vitest'
import { useWorkspaceStore } from './workspaceStore'
import { createWorkspace } from '../lib/workspace'

describe('workspaceStore', () => {
  beforeEach(() => {
    useWorkspaceStore.setState({ workspace: createWorkspace() })
  })

  it('adds a page and makes it active', () => {
    useWorkspaceStore.getState().addPage('Compare')

    const { workspace } = useWorkspaceStore.getState()
    expect(workspace.pages).toHaveLength(2)
    expect(workspace.pages[1].name).toBe('Compare')
    expect(workspace.activePageId).toBe(workspace.pages[1].id)
  })

  it('adds a panel to a page and persists the workspace', () => {
    const pageId = useWorkspaceStore.getState().workspace.pages[0].id

    useWorkspaceStore.getState().addPanel(pageId, { kind: 'pca', x: 0, y: 0, w: 6, h: 6 })

    expect(useWorkspaceStore.getState().workspace.pages[0].panels).toHaveLength(1)
    const saved = localStorage.getItem('pgobi-workspace')
    expect(saved).toContain('"kind":"pca"')
  })

  it('moves a panel and keeps its settings', () => {
    const store = useWorkspaceStore.getState()
    const pageId = store.workspace.pages[0].id
    store.addPanel(pageId, { kind: 'umap', x: 0, y: 0, w: 4, h: 4 })
    const panelId = useWorkspaceStore.getState().workspace.pages[0].panels[0].id
    useWorkspaceStore.getState().updatePanelSettings(pageId, panelId, { nNeighbors: 15 })

    useWorkspaceStore.getState().movePanel(pageId, panelId, { x: 3, y: 2, w: 8, h: 5 })

    const panel = useWorkspaceStore.getState().workspace.pages[0].panels[0]
    expect(panel).toMatchObject({ x: 3, y: 2, w: 8, h: 5 })
    expect(panel.settings).toEqual({ nNeighbors: 15 })
  })
})
