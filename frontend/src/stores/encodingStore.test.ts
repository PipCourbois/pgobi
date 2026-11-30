import { describe, it, expect, beforeEach } from 'vitest'
import { useEncodingStore } from './encodingStore'
import { defaultEncodings } from '../lib/encodings'

describe('encodingStore', () => {
  beforeEach(() => {
    useEncodingStore.setState({ encodings: defaultEncodings() })
  })

  it('changes one encoding and keeps the others', () => {
    useEncodingStore.getState().setEncodings({ colorBy: 'species' })

    const { encodings } = useEncodingStore.getState()
    expect(encodings.colorBy).toBe('species')
    expect(encodings.glyph).toBe('circle')
  })

  it('saves the encodings so a refresh keeps them', () => {
    useEncodingStore.getState().setEncodings({ sizeBy: 'rainfall' })

    expect(localStorage.getItem('pgobi-encodings')).toContain('"sizeBy":"rainfall"')
  })
})
