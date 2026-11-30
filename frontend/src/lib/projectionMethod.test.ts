import { describe, it, expect } from 'vitest'
import { projectionMethodOf, PROJECTION_METHODS } from './projectionMethod'

describe('projectionMethodOf', () => {
  it('defaults to PCA when the panel has no method stored', () => {
    expect(projectionMethodOf({})).toBe('pca')
  })

  it('returns the stored method when it is one of the three', () => {
    expect(projectionMethodOf({ method: 'tsne' })).toBe('tsne')
    expect(projectionMethodOf({ method: 'umap' })).toBe('umap')
  })

  it('falls back to PCA for an unknown stored method', () => {
    expect(projectionMethodOf({ method: 'lda' })).toBe('pca')
    expect(projectionMethodOf({ method: 3 })).toBe('pca')
  })

  it('lists the three methods in order', () => {
    expect(PROJECTION_METHODS).toEqual(['pca', 'tsne', 'umap'])
  })
})
