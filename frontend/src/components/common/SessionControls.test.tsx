import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { SessionControls } from './SessionControls'

describe('SessionControls', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows the three session actions', () => {
    render(<SessionControls />)

    expect(screen.getByRole('button', { name: 'Save session' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Load session' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Copy share link' })).toBeTruthy()
  })

  it('copies a share link that starts with the session fragment', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    localStorage.setItem('pgobi-labels', JSON.stringify({ state: { labels: {} }, version: 0 }))

    render(<SessionControls />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy share link' }))

    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1))
    expect(writeText.mock.calls[0][0]).toContain('#session=')
    expect(await screen.findByText(/Share link copied/)).toBeTruthy()
  })

  it('reports a file that is not a pgobi session and does not replace the state', async () => {
    const { container } = render(<SessionControls />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['{"format":"other"}'], 'notes.json', { type: 'application/json' })

    fireEvent.change(input, { target: { files: [file] } })

    expect(await screen.findByText('This file is not a pgobi session.')).toBeTruthy()
    expect(localStorage.getItem('pgobi-labels')).toBeNull()
  })
})
