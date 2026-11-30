/**
 * Workspace store: the pages and panels the user has set up.
 *
 * Saved in localStorage, so a refresh keeps the layout. Actions wrap the pure
 * functions in lib/workspace.ts.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  addPage,
  addPanel,
  createWorkspace,
  deletePage,
  movePanel,
  removePanel,
  renamePage,
  setActivePage,
  updatePanelSettings,
  type NewPanel,
  type PanelLayout,
  type Workspace,
} from '../lib/workspace'

interface WorkspaceState {
  workspace: Workspace
  addPage: (name: string) => void
  renamePage: (pageId: string, name: string) => void
  deletePage: (pageId: string) => void
  setActivePage: (pageId: string) => void
  addPanel: (pageId: string, panel: NewPanel) => void
  removePanel: (pageId: string, panelId: string) => void
  movePanel: (pageId: string, panelId: string, layout: PanelLayout) => void
  updatePanelSettings: (pageId: string, panelId: string, settings: Record<string, unknown>) => void
  resetWorkspace: () => void // a single empty page, as on a first visit
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      workspace: createWorkspace(),
      addPage: (name) => set((state) => ({ workspace: addPage(state.workspace, name) })),
      renamePage: (pageId, name) =>
        set((state) => ({ workspace: renamePage(state.workspace, pageId, name) })),
      deletePage: (pageId) => set((state) => ({ workspace: deletePage(state.workspace, pageId) })),
      setActivePage: (pageId) =>
        set((state) => ({ workspace: setActivePage(state.workspace, pageId) })),
      addPanel: (pageId, panel) =>
        set((state) => ({ workspace: addPanel(state.workspace, pageId, panel) })),
      removePanel: (pageId, panelId) =>
        set((state) => ({ workspace: removePanel(state.workspace, pageId, panelId) })),
      movePanel: (pageId, panelId, layout) =>
        set((state) => ({ workspace: movePanel(state.workspace, pageId, panelId, layout) })),
      updatePanelSettings: (pageId, panelId, settings) =>
        set((state) => ({
          workspace: updatePanelSettings(state.workspace, pageId, panelId, settings),
        })),
      resetWorkspace: () => set({ workspace: createWorkspace() }),
    }),
    { name: 'pgobi-workspace' }
  )
)
