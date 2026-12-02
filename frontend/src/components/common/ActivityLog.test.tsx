import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { ActivityLog } from './ActivityLog'
import { useActivityStore } from '../../stores/activityStore'
import { describeEvent } from '../../lib/activityFormat'
import type { ActivityEvent } from '../../types/activity'

const olderUpload: ActivityEvent = {
  id: 'event-1',
  timestamp: Date.UTC(2026, 11, 1, 9, 0, 0),
  type: 'dataset_upload',
  payload: { filename: 'iris.csv', rowCount: 150, columnCount: 5 },
}

const newerBrush: ActivityEvent = {
  id: 'event-2',
  timestamp: Date.UTC(2026, 11, 1, 9, 5, 0),
  type: 'brush_selection',
  payload: { count: 42 },
}

describe('ActivityLog', () => {
  beforeEach(() => {
    useActivityStore.setState({ events: [] })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('says there is no activity and disables clearing when the log is empty', () => {
    render(<ActivityLog />)

    expect(screen.getByText('No activity yet.')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Clear log' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('lists the newest event first', () => {
    useActivityStore.setState({ events: [olderUpload, newerBrush] })

    render(<ActivityLog />)

    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText(describeEvent(newerBrush))).toBeTruthy()
    expect(within(items[1]).getByText(describeEvent(olderUpload))).toBeTruthy()
  })

  it('clears the log when the user confirms', () => {
    useActivityStore.setState({ events: [olderUpload, newerBrush] })
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<ActivityLog />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear log' }))

    expect(useActivityStore.getState().events).toEqual([])
    expect(screen.getByText('No activity yet.')).toBeTruthy()
  })

  it('keeps the log when the user cancels the clear', () => {
    useActivityStore.setState({ events: [olderUpload] })
    vi.spyOn(window, 'confirm').mockReturnValue(false)

    render(<ActivityLog />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear log' }))

    expect(useActivityStore.getState().events).toHaveLength(1)
  })
})
