import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import FileUpload from './FileUpload'
import { uploadDataset } from '../../lib/api/datasets'
import { useActivityStore } from '../../stores/activityStore'

vi.mock('../../lib/api/datasets', () => ({
  uploadDataset: vi.fn(),
}))

const uploadMock = vi.mocked(uploadDataset)

function renderUpload() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  const view = render(
    <QueryClientProvider client={client}>
      <FileUpload />
    </QueryClientProvider>
  )
  const input = view.container.querySelector('input[type="file"]') as HTMLInputElement
  return { ...view, input }
}

function csvFile(name = 'iris.csv', type = 'text/csv'): File {
  return new File(['a,b\n1,2\n'], name, { type })
}

const uploadedDataset = {
  message: 'ok',
  dataset: {
    id: 'd1',
    metadata: { filename: 'iris.csv', row_count: 1, column_count: 2, columns: ['a', 'b'], dtypes: { a: 'int64', b: 'int64' } },
    preview: { head: [], tail: [] },
  },
}

describe('FileUpload', () => {
  beforeEach(() => {
    uploadMock.mockReset()
    useActivityStore.setState({ events: [] })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('invites the user to drop or browse for a CSV file', () => {
    renderUpload()

    expect(screen.getByText('Drop your CSV file here, or click to browse')).toBeTruthy()
    expect(screen.getByText('Maximum file size: 50MB')).toBeTruthy()
  })

  it('rejects a file that is not a CSV without calling the server', () => {
    const { input } = renderUpload()

    fireEvent.change(input, { target: { files: [csvFile('notes.txt', 'text/plain')] } })

    expect(screen.getByText('Please upload a CSV file (.csv extension)')).toBeTruthy()
    expect(uploadMock).not.toHaveBeenCalled()
  })

  it('rejects a file over 50MB', () => {
    const { input } = renderUpload()
    const big = csvFile()
    Object.defineProperty(big, 'size', { value: 51 * 1024 * 1024 })

    fireEvent.change(input, { target: { files: [big] } })

    expect(screen.getByText('File is too large. Maximum size is 50MB.')).toBeTruthy()
    expect(uploadMock).not.toHaveBeenCalled()
  })

  it('uploads a valid CSV chosen with the browse input', async () => {
    uploadMock.mockResolvedValue(uploadedDataset)
    const { input } = renderUpload()

    fireEvent.change(input, { target: { files: [csvFile()] } })

    await waitFor(() => expect(uploadMock).toHaveBeenCalledTimes(1))
    expect(uploadMock.mock.calls[0][0].name).toBe('iris.csv')
    await waitFor(() => expect(useActivityStore.getState().events).toHaveLength(1))
  })

  it('uploads a CSV dropped on the drop zone', async () => {
    uploadMock.mockResolvedValue(uploadedDataset)
    const { container } = renderUpload()
    const zone = container.querySelector('.border-dashed') as HTMLElement

    fireEvent.drop(zone, { dataTransfer: { files: [csvFile('drop.csv')] } })

    await waitFor(() => expect(uploadMock).toHaveBeenCalledTimes(1))
  })

  it('shows the upload error when the server rejects the file', async () => {
    uploadMock.mockRejectedValue(new Error('Bad header row'))
    const { input } = renderUpload()

    fireEvent.change(input, { target: { files: [csvFile()] } })

    expect(await screen.findByText('Upload failed')).toBeTruthy()
    expect(screen.getByText('Bad header row')).toBeTruthy()
  })
})
