import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { EncodingBar } from './EncodingBar'
import { useDatasetStore } from '../../stores/datasetStore'
import { useEncodingStore } from '../../stores/encodingStore'
import { useBrushStore } from '../../stores/brushStore'
import { useActivityStore } from '../../stores/activityStore'

vi.mock('../../hooks/useNumericColumns', () => ({
  useNumericColumns: () => ['sepal', 'petal'],
}))

const metadata = {
  filename: 'iris.csv',
  row_count: 3,
  column_count: 3,
  columns: ['sepal', 'petal', 'species'],
  dtypes: { sepal: 'float64', petal: 'float64', species: 'object' },
}

describe('EncodingBar', () => {
  beforeEach(() => {
    useDatasetStore.setState({ metadata } as never)
    useEncodingStore.setState({ encodings: {} } as never)
    useBrushStore.getState().resetBrushes()
    useActivityStore.setState({ events: [] })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders nothing when no dataset is loaded', () => {
    useDatasetStore.setState({ metadata: null } as never)

    const { container } = render(<EncodingBar />)

    expect(container.firstChild).toBeNull()
  })

  it('offers the four shared encodings', () => {
    render(<EncodingBar />)

    expect(screen.getByText('Colour By')).toBeTruthy()
    expect(screen.getByText('Size By')).toBeTruthy()
    expect(screen.getByText('Shape By')).toBeTruthy()
    expect(screen.getByText('Fill By')).toBeTruthy()
  })

  it('disables Reset brushes when nothing is brushed', () => {
    render(<EncodingBar />)

    expect((screen.getByRole('button', { name: 'Reset brushes (0)' }) as HTMLButtonElement).disabled).toBe(true)
  })
})
