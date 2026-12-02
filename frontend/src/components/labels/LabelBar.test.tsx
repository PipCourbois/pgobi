import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { LabelBar } from './LabelBar'
import { useDatasetStore } from '../../stores/datasetStore'
import { useLabelStore } from '../../stores/labelStore'
import { downloadBlob } from '../../lib/export'

vi.mock('../../lib/export', () => ({ downloadBlob: vi.fn() }))

const fullRowsMock = vi.hoisted(() => ({ rows: null as unknown }))
vi.mock('../../hooks/useFullRows', () => ({
  useFullRows: () => fullRowsMock.rows,
}))

const metadata = {
  filename: 'iris.csv',
  row_count: 2,
  column_count: 2,
  columns: ['a', 'b'],
  dtypes: { a: 'int64', b: 'int64' },
}

describe('LabelBar', () => {
  beforeEach(() => {
    vi.mocked(downloadBlob).mockClear()
    fullRowsMock.rows = null
    useDatasetStore.setState({ metadata } as never)
    useLabelStore.setState({ labels: {} } as never)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows how many points are labelled', () => {
    useLabelStore.setState({ labels: { '0': 'outlier', '1': 'cluster B' } } as never)

    render(<LabelBar />)

    expect(screen.getByText(/Labelled points: 2/)).toBeTruthy()
  })

  it('disables export until the full dataset has loaded', () => {
    render(<LabelBar />)

    expect((screen.getByRole('button', { name: 'Export labelled CSV' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('downloads a labelled CSV once the rows are loaded', () => {
    fullRowsMock.rows = [
      { a: 1, b: 2 },
      { a: 3, b: 4 },
    ]
    useLabelStore.setState({ labels: { '1': 'cluster B' } } as never)

    render(<LabelBar />)
    fireEvent.click(screen.getByRole('button', { name: 'Export labelled CSV' }))

    expect(downloadBlob).toHaveBeenCalledTimes(1)
    const [blob, filename] = vi.mocked(downloadBlob).mock.calls[0]
    expect(filename).toBe('pgobi-labelled.csv')
    expect(blob.type).toBe('text/csv;charset=utf-8')
  })

  it('renders nothing when no dataset is loaded', () => {
    useDatasetStore.setState({ metadata: null } as never)

    const { container } = render(<LabelBar />)

    expect(container.firstChild).toBeNull()
  })
})
