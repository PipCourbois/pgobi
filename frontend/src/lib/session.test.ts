import { describe, expect, it } from 'vitest'
import { SAVED_STORAGE_KEYS } from './resetAll'
import {
  SESSION_FORMAT,
  SESSION_VERSION,
  applySession,
  buildSession,
  decodeShareHash,
  encodeShareHash,
  parseSession,
} from './session'

const savedAt = '2026-12-02T10:00:00.000Z'

/** A saved state where only the brushes key is set */
const brushesOnly = (key: string) => (key === 'pgobi-brushes' ? '{"state":{"brushes":[]},"version":0}' : null)

describe('buildSession and applySession', () => {
  it('snapshots every saved key, with null for keys that are not set', () => {
    const session = buildSession(brushesOnly, savedAt)

    expect(Object.keys(session.storage).sort()).toEqual([...SAVED_STORAGE_KEYS].sort())
    expect(session.storage['pgobi-brushes']).toContain('brushes')
    expect(session.storage['pgobi-dataset']).toBeNull()
  })

  it('writes every saved key back, clearing the ones the session lacks', () => {
    const session = buildSession(brushesOnly, savedAt)
    const written = new Map<string, string | null>()
    applySession(session, (key, value) => written.set(key, value))

    expect(written.size).toBe(SAVED_STORAGE_KEYS.length)
    expect(written.get('pgobi-brushes')).toBe(session.storage['pgobi-brushes'])
    expect(written.get('pgobi-labels')).toBeNull()
  })
})

describe('parseSession', () => {
  const valid = () => JSON.stringify(buildSession(brushesOnly, savedAt))

  it('accepts a session it wrote itself', () => {
    expect(parseSession(valid()).savedAt).toBe(savedAt)
  })

  it('rejects text that is not JSON', () => {
    expect(() => parseSession('not json')).toThrow('not valid JSON')
  })

  it('rejects a file that is not a pgobi session', () => {
    expect(() => parseSession('{"format":"something-else"}')).toThrow('not a pgobi session')
  })

  it('rejects another session version', () => {
    const newer = { ...JSON.parse(valid()), version: SESSION_VERSION + 1 }
    expect(() => parseSession(JSON.stringify(newer))).toThrow(`version ${SESSION_VERSION + 1}`)
  })

  it('rejects an unknown storage key', () => {
    const data = JSON.parse(valid())
    data.storage['pgobi-something-else'] = '{}'
    expect(() => parseSession(JSON.stringify(data))).toThrow('unknown key')
  })

  it('rejects a stored value that is not valid JSON', () => {
    const data = JSON.parse(valid())
    data.storage['pgobi-brushes'] = '{broken'
    expect(() => parseSession(JSON.stringify(data))).toThrow('not valid JSON')
  })

  it('rejects a session with no contents', () => {
    expect(() => parseSession(JSON.stringify({ format: SESSION_FORMAT, version: SESSION_VERSION }))).toThrow(
      'missing its contents'
    )
  })
})

describe('share links', () => {
  it('round-trips a session through the URL fragment', async () => {
    const session = buildSession(brushesOnly, savedAt)
    const hash = await encodeShareHash(session)

    expect(hash.startsWith('#session=')).toBe(true)
    expect(await decodeShareHash(hash)).toEqual(session)
  })

  it('refuses a session too large for a link', async () => {
    // Pseudo-random text does not compress, so the link grows past the limit
    let seed = 1
    let big = ''
    for (let i = 0; i < 20000; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff
      big += String.fromCharCode(33 + (seed % 90))
    }
    const session = buildSession((key) => (key === 'pgobi-labels' ? JSON.stringify(big) : null), savedAt)

    await expect(encodeShareHash(session)).rejects.toThrow('too large')
  })

  it('leaves the activity log out of the link and keeps the rest of the state', async () => {
    const session = buildSession(
      (key) => (key === 'pgobi_activity_log' ? '[{"type":"brush"}]' : brushesOnly(key)),
      savedAt
    )
    const restored = await decodeShareHash(await encodeShareHash(session))

    expect(restored.storage['pgobi_activity_log']).toBeNull()
    expect(restored.storage['pgobi-brushes']).toBe(session.storage['pgobi-brushes'])
  })

  it('reports a damaged link', async () => {
    await expect(decodeShareHash('#session=%%%not-base64')).rejects.toThrow('damaged')
  })

  it('rejects a fragment that is not a session link', async () => {
    await expect(decodeShareHash('#other=abc')).rejects.toThrow('does not hold a session')
  })
})
