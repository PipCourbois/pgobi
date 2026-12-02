/**
 * Sessions: save the whole app state to a file or a share link, and restore it.
 *
 * A session is a snapshot of every saved localStorage key (the same keys Reset All clears),
 * stored as the raw JSON text each store wrote. Restoring writes those keys back and reloads
 * the page, so each store rehydrates exactly as it was saved.
 *
 * The uploaded dataset stays on the server, so a session only restores where that server
 * still has the dataset.
 */

import { SAVED_STORAGE_KEYS } from './resetAll'

export const SESSION_FORMAT = 'pgobi-session'
export const SESSION_VERSION = 1
/** Share links start with this text in the URL fragment */
export const SHARE_HASH_PREFIX = '#session='
/** Longest share link we will produce; longer ones fail with a message to save a file instead */
export const MAX_SHARE_LENGTH = 8000
const ACTIVITY_LOG_KEY = 'pgobi_activity_log'

export interface Session {
  format: string
  version: number
  savedAt: string
  /** The raw JSON text of each saved key, or null when the key was not set */
  storage: Record<string, string | null>
}

/** Snapshot every saved key using the given reader */
export function buildSession(read: (key: string) => string | null, savedAt: string): Session {
  const storage: Record<string, string | null> = {}
  for (const key of SAVED_STORAGE_KEYS) {
    storage[key] = read(key)
  }
  return { format: SESSION_FORMAT, version: SESSION_VERSION, savedAt, storage }
}

function isJson(text: string): boolean {
  try {
    JSON.parse(text)
    return true
  } catch {
    return false
  }
}

/**
 * Check a session's shape, then return it. Throws with a readable message when the file is
 * not a pgobi session, comes from another version, or holds keys or values we do not expect.
 */
export function parseSession(text: string): Session {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('This file is not valid JSON.')
  }
  if (typeof data !== 'object' || data === null) {
    throw new Error('This file is not a pgobi session.')
  }
  const candidate = data as Partial<Session>
  if (candidate.format !== SESSION_FORMAT) {
    throw new Error('This file is not a pgobi session.')
  }
  if (candidate.version !== SESSION_VERSION) {
    throw new Error(`This session is version ${String(candidate.version)}; this app reads version ${SESSION_VERSION}.`)
  }
  if (typeof candidate.savedAt !== 'string' || typeof candidate.storage !== 'object' || candidate.storage === null) {
    throw new Error('The session file is missing its contents.')
  }

  const allowed = new Set<string>(SAVED_STORAGE_KEYS)
  for (const [key, value] of Object.entries(candidate.storage)) {
    if (!allowed.has(key)) {
      throw new Error(`The session holds an unknown key: ${key}.`)
    }
    if (value !== null && typeof value !== 'string') {
      throw new Error(`The session value for ${key} is not text.`)
    }
    if (value !== null && !isJson(value)) {
      throw new Error(`The session value for ${key} is not valid JSON.`)
    }
  }
  return candidate as Session
}

/** Write each saved key from the session; keys the session lacks are cleared */
export function applySession(session: Session, write: (key: string, value: string | null) => void): void {
  for (const key of SAVED_STORAGE_KEYS) {
    write(key, session.storage[key] ?? null)
  }
}

/** Base64url text for some bytes */
function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Bytes for base64url text */
function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(text.length / 4) * 4, '=')
  const binary = atob(base64)
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

/**
 * Run bytes through a compression stream and collect the output chunks.
 * The cast is needed because the DOM types describe the writable side as BufferSource.
 */
async function transform(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const input = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes)
      controller.close()
    },
  })
  const transformer = stream as unknown as TransformStream<Uint8Array, Uint8Array>
  const reader = input.pipeThrough(transformer).getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    total += value.length
  }
  const joined = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    joined.set(chunk, offset)
    offset += chunk.length
  }
  return joined
}

/**
 * The share link fragment for a session. The fragment is never sent to the server, and it
 * holds the compressed session. Throws when the link would be too long to share.
 */
export async function encodeShareHash(session: Session): Promise<string> {
  // The activity log can be megabytes and describes this browser's history, so it stays out of links
  const shared: Session = { ...session, storage: { ...session.storage, [ACTIVITY_LOG_KEY]: null } }
  const compressed = await transform(
    new TextEncoder().encode(JSON.stringify(shared)),
    new CompressionStream('deflate-raw')
  )
  const hash = SHARE_HASH_PREFIX + toBase64Url(compressed)
  if (hash.length > MAX_SHARE_LENGTH) {
    throw new Error('This session is too large for a share link. Save it as a file instead.')
  }
  return hash
}

/** Read a session back from a share link fragment (the text from `#session=` on) */
export async function decodeShareHash(hash: string): Promise<Session> {
  if (!hash.startsWith(SHARE_HASH_PREFIX)) {
    throw new Error('This link does not hold a session.')
  }
  let json: string
  try {
    const bytes = await transform(fromBase64Url(hash.slice(SHARE_HASH_PREFIX.length)), new DecompressionStream('deflate-raw'))
    json = new TextDecoder().decode(bytes)
  } catch {
    throw new Error('This share link is damaged or incomplete.')
  }
  return parseSession(json)
}
