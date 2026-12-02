import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import DatasetPreview from './DatasetPreview'
import type { Metadata, Preview } from '../../types/dataset'

const metadata: Metadata = {
  filename: 'iris.csv',
  row_count: 12345,
  column_count: 3,
  columns: ['sepal_length', 'species', 'petal_width'],
  dtypes: { sepal_length: 'float64', species: 'object', petal_width: 'float64' },
}

const preview: Preview = {
  head: [{ sepal_length: 5.1, species: 'setosa', petal_width: 0.2 }],
  tail: [{ sepal_length: 6.3, species: null, petal_width: 2.5 }],
}

describe('DatasetPreview', () => {
  it('shows the filename, the row count with separators and the column count', () => {
    render(<DatasetPreview metadata={metadata} preview={preview} />)

    expect(screen.getByText('iris.csv')).toBeTruthy()
    expect(screen.getByText('12,345')).toBeTruthy()
    expect(screen.getByText('3')).toBeTruthy()
  })

  it('counts numeric and categorical columns from the dtypes', () => {
    render(<DatasetPreview metadata={metadata} preview={preview} />)

    expect(screen.getByText('2 Numeric')).toBeTruthy()
    expect(screen.getByText('1 Categorical')).toBeTruthy()
  })

  it('shows the first rows and the last rows in their own tables', () => {
    render(<DatasetPreview metadata={metadata} preview={preview} />)

    const [headTable] = screen.getAllByRole('table')
    expect(within(headTable).getByText('setosa')).toBeTruthy()
    expect(screen.getByText('Preview (First 10 Rows)')).toBeTruthy()
    expect(screen.getByText('Preview (Last 10 Rows)')).toBeTruthy()
  })

  it('shows a dash for a missing value', () => {
    render(<DatasetPreview metadata={metadata} preview={preview} />)

    expect(screen.getByText('—')).toBeTruthy()
  })

  it('leaves out the last-rows table when there is no tail', () => {
    render(<DatasetPreview metadata={metadata} preview={{ head: preview.head, tail: [] }} />)

    expect(screen.queryByText('Preview (Last 10 Rows)')).toBeNull()
  })
})
