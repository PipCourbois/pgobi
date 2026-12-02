import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { PanelCard } from './PanelCard'
import type { Panel } from '../../lib/workspace'

vi.mock('../visualizations/Histogram', async () => {
  const React = await import('react')
  return { Histogram: () => React.createElement('div', null, 'histogram body') }
})

vi.mock('../common/ExportButtons', async () => {
  const React = await import('react')
  return { ExportButtons: () => React.createElement('span', null, 'export buttons') }
})

const histogramPanel: Panel = { id: 'p1', kind: 'histogram', x: 0, y: 0, w: 6, h: 10, settings: {} } as Panel

describe('PanelCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('titles the panel with its plot name and shows the plot body', () => {
    render(
      <PanelCard panel={histogramPanel} numericColumns={['a']} onSettingsChange={vi.fn()} onRemove={vi.fn()} />
    )

    expect(screen.getByText('Histogram')).toBeTruthy()
    expect(screen.getByText('histogram body')).toBeTruthy()
    expect(screen.getByText('export buttons')).toBeTruthy()
  })

  it('calls onRemove when the user clicks Remove', () => {
    const onRemove = vi.fn()
    render(
      <PanelCard panel={histogramPanel} numericColumns={['a']} onSettingsChange={vi.fn()} onRemove={onRemove} />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))

    expect(onRemove).toHaveBeenCalledTimes(1)
  })
})
