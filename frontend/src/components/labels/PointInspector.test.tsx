import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { PointInspector } from './PointInspector'
import { useDatasetStore } from '../../stores/datasetStore'
import { useLabelStore } from '../../stores/labelStore'
import { useActivityStore } from '../../stores/activityStore'

const fullRowsMock = vi.hoisted(() => ({ rows: null as unknown }))
vi.mock('../../hooks/useFullRows', () => ({
  useFullRows: () => fullRowsMock.rows,
}))

const metadata = {
  filename: 'iris.csv',
  row_count: 2,
  column_count: 2,
  columns: ['species', 'petal'],
  dtypes: { species: 'object', petal: 'float64' },
}

describe('PointInspector', () => {
  beforeEach(() => {
    fullRowsMock.rows = [
      { species: 'setosa', petal: 0.2 },
      { species: 'virginica', petal: 2.3 },
    ]
    useDatasetStore.setState({ metadata } as never)
    useLabelStore.setState({ labels: {}, inspectedRow: null } as never)
    useActivityStore.setState({ events: [] })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders nothing when no point has been inspected', () => {
    const { container } = render(<PointInspector />)

    expect(container.firstChild).toBeNull()
  })

  it('shows every column of the inspected row, numbered from one', () => {
    useLabelStore.getState().inspectRow(1)

    render(<PointInspector />)

    expect(screen.getByRole('complementary', { name: 'Point inspector' })).toBeTruthy()
    expect(screen.getByText('Row 2')).toBeTruthy()
    expect(screen.getByText('virginica')).toBeTruthy()
    expect(screen.getByText('2.3')).toBeTruthy()
  })

  it('saves the trimmed label and logs it', () => {
    useLabelStore.getState().inspectRow(0)

    render(<PointInspector />)
    fireEvent.change(screen.getByPlaceholderText('Short note for this point'), {
      target: { value: '  outlier  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save label' }))

    expect(useLabelStore.getState().labels['0']).toBe('outlier')
    expect(useActivityStore.getState().events.slice(-1)[0]?.payload).toEqual({ rowIndex: 0, label: 'outlier' })
  })

  it('logs a cleared label as null', () => {
    useLabelStore.setState({ labels: { '0': 'old' }, inspectedRow: 0 } as never)

    render(<PointInspector />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save label' }))

    expect(useActivityStore.getState().events.slice(-1)[0]?.payload).toEqual({ rowIndex: 0, label: null })
  })

  it('closes when the user clicks the close button', () => {
    useLabelStore.getState().inspectRow(0)

    render(<PointInspector />)
    fireEvent.click(screen.getByRole('button', { name: 'Close inspector' }))

    expect(useLabelStore.getState().inspectedRow).toBeNull()
  })
})
