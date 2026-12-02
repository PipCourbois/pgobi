import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ScatterplotControls } from './ScatterplotControls'
import { useDatasetStore } from '../../stores/datasetStore'
import { useActivityStore } from '../../stores/activityStore'
import { useBrushStore } from '../../stores/brushStore'

vi.mock('../../hooks/useNumericColumns', () => ({
  useNumericColumns: () => ['sepal', 'petal'],
}))
vi.mock('../../hooks/useCategoricalColumns', () => ({
  useCategoricalColumns: () => ['species'],
}))

const metadata = {
  filename: 'iris.csv',
  row_count: 3,
  column_count: 3,
  columns: ['sepal', 'petal', 'species'],
  dtypes: { sepal: 'float64', petal: 'float64', species: 'object' },
}

/** The dropdown that sits under a label. Select does not link its label, so look next to the text. */
function selectUnder(labelText: string): HTMLSelectElement {
  const label = screen.getByText(labelText)
  const select = label.parentElement?.querySelector('select')
  if (!select) throw new Error(`No select under "${labelText}"`)
  return select
}

function renderControls() {
  const onXAxisChange = vi.fn()
  const onYAxisChange = vi.fn()
  render(
    <ScatterplotControls xAxis={null} yAxis={null} onXAxisChange={onXAxisChange} onYAxisChange={onYAxisChange} />
  )
  return { onXAxisChange, onYAxisChange }
}

describe('ScatterplotControls', () => {
  beforeEach(() => {
    useDatasetStore.setState({ metadata } as never)
    useActivityStore.setState({ events: [] })
    useBrushStore.getState().resetBrushes()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders nothing when there is no dataset', () => {
    useDatasetStore.setState({ metadata: null } as never)

    const { container } = render(
      <ScatterplotControls xAxis={null} yAxis={null} onXAxisChange={vi.fn()} onYAxisChange={vi.fn()} />
    )

    expect(container.firstChild).toBeNull()
  })

  it('shows no brush summary when nothing is brushed', () => {
    renderControls()

    expect(screen.queryByText(/point\(s\) brushed/)).toBeNull()
  })

  it('reports the X axis change and logs it', () => {
    const { onXAxisChange } = renderControls()

    fireEvent.change(selectUnder('X Axis'), { target: { value: 'petal' } })

    expect(onXAxisChange).toHaveBeenCalledWith('petal')
    expect(useActivityStore.getState().events.slice(-1)[0]?.payload).toEqual({ axis: 'x', column: 'petal' })
  })

  it('reports the Y axis change and logs it', () => {
    const { onYAxisChange } = renderControls()

    fireEvent.change(selectUnder('Y Axis'), { target: { value: 'sepal' } })

    expect(onYAxisChange).toHaveBeenCalledWith('sepal')
    expect(useActivityStore.getState().events.slice(-1)[0]?.payload).toEqual({ axis: 'y', column: 'sepal' })
  })
})
