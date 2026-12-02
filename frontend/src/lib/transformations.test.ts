import { describe, it, expect } from 'vitest'
import {
  addTransform,
  applyTransform,
  deriveColumns,
  removeTransform,
  transformName,
  undoLastTransform,
  type Transform,
} from './transformations'

describe('applyTransform', () => {
  it('takes the log of positive values and keeps missing values missing', () => {
    expect(applyTransform([1, Math.E, null], 'log', 1)).toEqual([0, 1, null])
  })

  it('shifts data with zeros so the logs stay defined', () => {
    const out = applyTransform([0, 1, 9], 'log', 1)
    expect(out[0]).toBeCloseTo(0) // 0 is shifted to 1
    expect(out[2]).toBeCloseTo(Math.log(10))
  })

  it('shifts data with negatives so the smallest value becomes 1', () => {
    const out = applyTransform([-2, 0], 'log', 1)
    expect(out[0]).toBeCloseTo(0)
    expect(out[1]).toBeCloseTo(Math.log(3))
  })

  it('takes square roots and gives null for negatives', () => {
    expect(applyTransform([4, -1, null], 'sqrt', 1)).toEqual([2, null, null])
  })

  it('inverts non-zero values and gives null for zero', () => {
    expect(applyTransform([2, 0, -4], 'inverse', 1)).toEqual([0.5, null, -0.25])
  })

  it('standardizes to mean 0 and unit spread', () => {
    const out = applyTransform([1, 2, 3], 'zscore', 1) as number[]
    expect(out[1]).toBeCloseTo(0)
    expect(out[0]).toBeCloseTo(-out[2])
    expect(out[2]).toBeCloseTo(Math.sqrt(1.5))
  })

  it('gives zeros for a constant column when standardizing', () => {
    expect(applyTransform([5, 5], 'zscore', 1)).toEqual([0, 0])
  })

  it('scales to the 0 to 1 range', () => {
    expect(applyTransform([10, 20, 30], 'minmax', 1)).toEqual([0, 0.5, 1])
  })

  it('ranks values, averaging ties', () => {
    expect(applyTransform([10, 30, 20, 20, null], 'rank', 1)).toEqual([1, 4, 2.5, 2.5, null])
  })

  it('applies Box-Cox with lambda 0 as the log and other lambdas as a power', () => {
    expect(applyTransform([1, Math.E], 'boxcox', 0)).toEqual([0, 1])
    const power = applyTransform([4], 'boxcox', 0.5) as number[]
    expect(power[0]).toBeCloseTo((2 - 1) / 0.5)
  })

  it('gives null for non-positive values under Box-Cox', () => {
    const out = applyTransform([0, -1, 2], 'boxcox', 0)
    expect(out[0]).toBeNull()
    expect(out[1]).toBeNull()
  })
})

describe('transformName', () => {
  it('names a transformed column after its source', () => {
    expect(transformName({ source: 'Sepal.Length', kind: 'log', lambda: 1 })).toBe('log(Sepal.Length)')
    expect(transformName({ source: 'x', kind: 'zscore', lambda: 1 })).toBe('z(x)')
  })

  it('includes lambda for Box-Cox', () => {
    expect(transformName({ source: 'x', kind: 'boxcox', lambda: 0.5 })).toBe('boxcox(x, λ=0.5)')
  })
})

describe('deriveColumns', () => {
  it('adds each transform as a new column and leaves the original values alone', () => {
    const rows = [
      { a: 1, b: 'x' },
      { a: 4, b: 'y' },
    ]
    const transforms: Transform[] = [{ id: '1', source: 'a', kind: 'sqrt', lambda: 1 }]
    expect(deriveColumns(rows, transforms)).toEqual([
      { a: 1, b: 'x', 'sqrt(a)': 1 },
      { a: 4, b: 'y', 'sqrt(a)': 2 },
    ])
  })

  it('returns the same rows when there are no transforms', () => {
    const rows = [{ a: 1 }]
    expect(deriveColumns(rows, [])).toBe(rows)
  })
})

describe('transform list changes', () => {
  it('adds a transform and refuses a duplicate of the same name', () => {
    const first = addTransform([], { source: 'a', kind: 'log', lambda: 1 })
    expect(first.transforms).toHaveLength(1)
    const again = addTransform(first.transforms, { source: 'a', kind: 'log', lambda: 1 })
    expect(again.added).toBe(false)
    expect(again.transforms).toHaveLength(1)
  })

  it('undoes the most recent transform first', () => {
    let list = addTransform([], { source: 'a', kind: 'log', lambda: 1 }).transforms
    list = addTransform(list, { source: 'b', kind: 'sqrt', lambda: 1 }).transforms
    const undone = undoLastTransform(list)
    expect(undone.removed?.source).toBe('b')
    expect(undone.transforms.map((t) => t.source)).toEqual(['a'])
  })

  it('does nothing to an empty list on undo', () => {
    expect(undoLastTransform([])).toEqual({ transforms: [], removed: undefined })
  })

  it('removes a transform by id and keeps the others', () => {
    const list = addTransform([], { source: 'a', kind: 'log', lambda: 1 }).transforms
    const withTwo = addTransform(list, { source: 'b', kind: 'sqrt', lambda: 1 }).transforms
    const [keep, drop] = withTwo
    expect(removeTransform(withTwo, drop.id)).toEqual([keep])
  })
})
