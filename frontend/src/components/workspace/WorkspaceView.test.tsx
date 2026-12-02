import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { WorkspaceView } from './WorkspaceView'
import { useWorkspaceStore } from '../../stores/workspaceStore'

vi.mock('react-grid-layout', async () => {
  const React = await import('react')
  const GridLayout = ({ children }: { children?: React.ReactNode }) =>
    React.createElement('div', { 'data-testid': 'grid' }, children)
  return { __esModule: true, default: GridLayout, WidthProvider: (component: unknown) => component }
})
vi.mock('react-grid-layout/css/styles.css', () => ({}))
vi.mock('react-resizable/css/styles.css', () => ({}))

vi.mock('./EncodingBar', async () => {
  const React = await import('react')
  return { EncodingBar: () => React.createElement('div', null, 'encoding bar') }
})
vi.mock('../transforms/TransformPanel', async () => {
  const React = await import('react')
  return { TransformPanel: () => React.createElement('div', null, 'transform panel') }
})
vi.mock('../labels/LabelBar', async () => {
  const React = await import('react')
  return { LabelBar: () => React.createElement('div', null, 'label bar') }
})
vi.mock('../labels/PointInspector', () => ({ PointInspector: () => null }))
vi.mock('./PanelCard', async () => {
  const React = await import('react')
  return {
    PanelCard: ({ panel, onRemove }: { panel: { kind: string }; onRemove: () => void }) =>
      React.createElement(
        'div',
        null,
        React.createElement('span', null, `panel ${panel.kind}`),
        React.createElement('button', { type: 'button', onClick: onRemove }, 'remove panel')
      ),
  }
})

describe('WorkspaceView', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/')
    useWorkspaceStore.getState().resetWorkspace()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows the default page tab and says the page has no plots yet', () => {
    render(<WorkspaceView numericColumns={['a', 'b']} />)

    expect(screen.getByRole('button', { name: 'Page 1' })).toBeTruthy()
    expect(screen.getByText('This page has no plots yet.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add standard layout' })).toBeTruthy()
  })

  it('adds a page with the name the user types', () => {
    vi.spyOn(window, 'prompt').mockReturnValue('Clusters')

    render(<WorkspaceView numericColumns={['a']} />)
    fireEvent.click(screen.getByRole('button', { name: '+ Page' }))

    expect(screen.getByRole('button', { name: 'Clusters' })).toBeTruthy()
    expect(useWorkspaceStore.getState().workspace.pages).toHaveLength(2)
  })

  it('ignores a blank page name', () => {
    vi.spyOn(window, 'prompt').mockReturnValue('   ')

    render(<WorkspaceView numericColumns={['a']} />)
    fireEvent.click(screen.getByRole('button', { name: '+ Page' }))

    expect(useWorkspaceStore.getState().workspace.pages).toHaveLength(1)
  })

  it('keeps the only page from being deleted', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<WorkspaceView numericColumns={['a']} />)

    expect((screen.getByRole('button', { name: 'Delete page' }) as HTMLButtonElement).disabled).toBe(true)
    expect(confirm).not.toHaveBeenCalled()
  })

  it('adds the chosen plot to the page', () => {
    render(<WorkspaceView numericColumns={['a']} />)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'histogram' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add plot' }))

    const panels = useWorkspaceStore.getState().workspace.pages[0].panels
    expect(panels).toHaveLength(1)
    expect(panels[0].kind).toBe('histogram')
    expect(screen.getByText('panel histogram')).toBeTruthy()
  })

  it('removes a panel when its remove button is clicked', () => {
    render(<WorkspaceView numericColumns={['a']} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add plot' }))
    fireEvent.click(screen.getByRole('button', { name: 'remove panel' }))

    expect(useWorkspaceStore.getState().workspace.pages[0].panels).toHaveLength(0)
  })

  it('adds the standard layout of seven plots to an empty page', () => {
    render(<WorkspaceView numericColumns={['a']} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add standard layout' }))

    expect(useWorkspaceStore.getState().workspace.pages[0].panels).toHaveLength(7)
  })
})
