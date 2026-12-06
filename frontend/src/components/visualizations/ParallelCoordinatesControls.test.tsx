import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { columnSummary, ParallelCoordinatesControls } from './ParallelCoordinatesControls'
import { useDatasetStore } from '../../stores/datasetStore'

vi.mock('../../hooks/useNumericColumns', () => ({
  useNumericColumns: () => ['a', 'b', 'c', 'd', 'e', 'f'],
}))
vi.mock('../../hooks/useFullRows', () => ({ useFullRows: () => null }))

const metadata = {
  filename: 'six.csv',
  row_count: 3,
  column_count: 6,
  columns: ['a', 'b', 'c', 'd', 'e', 'f'],
  dtypes: { a: 'float64', b: 'float64', c: 'float64', d: 'float64', e: 'float64', f: 'float64' },
}

describe('columnSummary', () => {
  it('names up to four columns and counts the rest', () => {
    expect(columnSummary(['a', 'b'])).toBe('a, b')
    expect(columnSummary(['a', 'b', 'c', 'd', 'e', 'f'])).toBe('a, b, c, d +2 more')
    expect(columnSummary([])).toBe('none')
  })
})

describe('ParallelCoordinatesControls', () => {
  beforeEach(() => {
    useDatasetStore.setState({ metadata, preview: null } as never)
  })

  it('starts closed, showing only the summary, and opens the checkbox list on Choose', () => {
    render(<ParallelCoordinatesControls selectedDimensions={['a', 'b']} onDimensionsChange={vi.fn()} />)

    expect(screen.getByText(/a, b/)).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Choose' }))

    expect(screen.getAllByRole('checkbox')).toHaveLength(6)
    expect(screen.getByRole('button', { name: 'Done' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('starts open when no columns are chosen yet, so the user can pick some', () => {
    render(<ParallelCoordinatesControls selectedDimensions={[]} onDimensionsChange={vi.fn()} />)

    expect(screen.getAllByRole('checkbox')).toHaveLength(6)
  })
})
