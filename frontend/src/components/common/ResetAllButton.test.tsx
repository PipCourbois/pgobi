import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ResetAllButton } from './ResetAllButton'
import { useActivityStore } from '../../stores/activityStore'
import type { ActivityEvent } from '../../types/activity'

const resetAllState = vi.hoisted(() => vi.fn())
vi.mock('../../lib/resetAll', () => ({ resetAllState }))

const upload: ActivityEvent = {
  id: 'event-1',
  timestamp: Date.UTC(2026, 11, 1, 9, 0, 0),
  type: 'dataset_upload',
  payload: { filename: 'iris.csv', rowCount: 150, columnCount: 5 },
}

describe('ResetAllButton', () => {
  beforeEach(() => {
    resetAllState.mockClear()
    useActivityStore.setState({ events: [] })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('does nothing when the user declines the reset', () => {
    const onExportLog = vi.fn()
    vi.spyOn(window, 'confirm').mockReturnValue(false)

    render(<ResetAllButton onExportLog={onExportLog} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset all' }))

    expect(resetAllState).not.toHaveBeenCalled()
    expect(onExportLog).not.toHaveBeenCalled()
  })

  it('resets without offering an export when the activity log is empty', () => {
    const onExportLog = vi.fn()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<ResetAllButton onExportLog={onExportLog} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset all' }))

    expect(confirm).toHaveBeenCalledTimes(1)
    expect(onExportLog).not.toHaveBeenCalled()
    expect(resetAllState).toHaveBeenCalledTimes(1)
  })

  it('exports the log first when the user accepts the export offer', () => {
    useActivityStore.setState({ events: [upload] })
    const onExportLog = vi.fn()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<ResetAllButton onExportLog={onExportLog} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset all' }))

    expect(confirm.mock.calls[0][0]).toContain('(1 event)')
    expect(onExportLog).toHaveBeenCalledTimes(1)
    expect(resetAllState).toHaveBeenCalledTimes(1)
  })

  it('still resets when the user declines the export but confirms the reset', () => {
    useActivityStore.setState({ events: [upload] })
    const onExportLog = vi.fn()
    vi.spyOn(window, 'confirm')
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true)

    render(<ResetAllButton onExportLog={onExportLog} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset all' }))

    expect(onExportLog).not.toHaveBeenCalled()
    expect(resetAllState).toHaveBeenCalledTimes(1)
  })
})
