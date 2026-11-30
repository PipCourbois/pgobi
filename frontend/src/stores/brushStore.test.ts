import { describe, it, expect, beforeEach } from 'vitest'
import { useBrushStore } from './brushStore'
import { DEFAULT_BRUSH_STYLE, styleForRow } from '../lib/brushes'

describe('brushStore', () => {
  beforeEach(() => {
    useBrushStore.setState({ brushes: [] })
  })

  it('adds a brush with the given rows and style', () => {
    useBrushStore.getState().addBrush([3, 4], DEFAULT_BRUSH_STYLE)

    expect(styleForRow(useBrushStore.getState().brushes, 3)).toEqual(DEFAULT_BRUSH_STYLE)
  })

  it('resets every brush', () => {
    useBrushStore.getState().addBrush([3], DEFAULT_BRUSH_STYLE)
    useBrushStore.getState().resetBrushes()

    expect(useBrushStore.getState().brushes).toEqual([])
  })

  it('starts with the default brush style and changes it when asked', () => {
    expect(useBrushStore.getState().brushStyle).toEqual(DEFAULT_BRUSH_STYLE)

    useBrushStore.getState().setBrushStyle({ colour: '#00ff00', shape: 'square', filled: false })

    expect(useBrushStore.getState().brushStyle.shape).toBe('square')
  })

  it('saves the brushes so a refresh keeps them', () => {
    useBrushStore.getState().addBrush([7], DEFAULT_BRUSH_STYLE)

    expect(localStorage.getItem('pgobi-brushes')).toContain('"rows":[7]')
  })
})
