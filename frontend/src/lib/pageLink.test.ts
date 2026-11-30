import { describe, it, expect } from 'vitest'
import { pageIdFromSearch, pageSearch } from './pageLink'

describe('pageIdFromSearch', () => {
  it('reads the page id from the query string', () => {
    expect(pageIdFromSearch('?page=abc123')).toBe('abc123')
  })

  it('returns null when there is no page id', () => {
    expect(pageIdFromSearch('')).toBeNull()
    expect(pageIdFromSearch('?other=1')).toBeNull()
  })
})

describe('pageSearch', () => {
  it('builds the query string that opens a page', () => {
    expect(pageSearch('abc123')).toBe('?page=abc123')
  })

  it('encodes the page id', () => {
    expect(pageSearch('a b&c')).toBe('?page=a%20b%26c')
  })
})
