import { describe, it, expect } from 'vitest'
import { labelledCsv, setRowLabel } from './labels'

describe('setRowLabel', () => {
  it('adds a label to a row without changing the others', () => {
    const labels = setRowLabel({ '0': 'first' }, 2, 'third')
    expect(labels).toEqual({ '0': 'first', '2': 'third' })
  })

  it('trims the text and removes the label when the text is empty', () => {
    expect(setRowLabel({}, 1, '  outlier  ')).toEqual({ '1': 'outlier' })
    expect(setRowLabel({ '1': 'outlier' }, 1, '   ')).toEqual({})
  })

  it('does not change the labels it was given', () => {
    const before = { '0': 'a' }
    setRowLabel(before, 0, 'b')
    expect(before).toEqual({ '0': 'a' })
  })
})

describe('labelledCsv', () => {
  it('writes the columns and a label column, leaving unlabelled rows blank', () => {
    const csv = labelledCsv(
      ['x', 'species'],
      [
        { x: 1.5, species: 'setosa' },
        { x: 2, species: 'virginica' },
      ],
      { '1': 'big one' }
    )
    expect(csv).toBe('x,species,label\n1.5,setosa,\n2,virginica,big one\n')
  })

  it('quotes values that contain commas, quotes or line breaks', () => {
    const csv = labelledCsv(['name'], [{ name: 'a, "b"' }], { '0': 'line\nbreak' })
    expect(csv).toBe('name,label\n"a, ""b""","line\nbreak"\n')
  })

  it('writes missing values as empty cells', () => {
    expect(labelledCsv(['x'], [{ x: null }], {})).toBe('x,label\n,\n')
  })
})
