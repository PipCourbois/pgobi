/**
 * Session controls for the header: save the state to a file, load a file, copy a share link.
 *
 * A link opened in a browser (a URL with a session in its fragment) restores that session
 * once the viewer confirms, because it replaces what is saved in their browser.
 */

import { useEffect, useRef, useState } from 'react'
import {
  SHARE_HASH_PREFIX,
  applySession,
  buildSession,
  decodeShareHash,
  encodeShareHash,
  parseSession,
  type Session,
} from '../../lib/session'

const REPLACE_WARNING = 'This replaces the current state in this browser. Continue?'

function readKey(key: string): string | null {
  return window.localStorage.getItem(key)
}

function writeKey(key: string, value: string | null): void {
  if (value === null) {
    window.localStorage.removeItem(key)
  } else {
    window.localStorage.setItem(key, value)
  }
}

/** Write the session into this browser's saved state, then reload so every store picks it up */
function restoreAndReload(session: Session): void {
  applySession(session, writeKey)
  window.location.reload()
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.'
}

export function SessionControls() {
  const fileInput = useRef<HTMLInputElement>(null)
  const handledLink = useRef(false)
  const [message, setMessage] = useState<string | null>(null)

  // Open a shared link once: confirm, then restore its session
  useEffect(() => {
    const hash = window.location.hash
    if (handledLink.current || !hash.startsWith(SHARE_HASH_PREFIX)) return
    handledLink.current = true

    // The fragment is cleared either way, so a refresh does not ask again
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    decodeShareHash(hash)
      .then((session) => {
        if (window.confirm(`Open the shared session saved ${session.savedAt}? ${REPLACE_WARNING}`)) {
          restoreAndReload(session)
        }
      })
      .catch((error: unknown) => setMessage(messageOf(error)))
  }, [])

  const saveFile = () => {
    const session = buildSession(readKey, new Date().toISOString())
    const blob = new Blob([JSON.stringify(session, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `pgobi-session-${session.savedAt.split('T')[0]}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setMessage('Session saved to a file.')
  }

  const loadFile = async (file: File) => {
    try {
      const session = parseSession(await file.text())
      if (window.confirm(REPLACE_WARNING)) restoreAndReload(session)
    } catch (error: unknown) {
      setMessage(messageOf(error))
    } finally {
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const copyShareLink = async () => {
    try {
      const hash = await encodeShareHash(buildSession(readKey, new Date().toISOString()))
      const url = window.location.origin + window.location.pathname + hash
      await navigator.clipboard.writeText(url)
      setMessage('Share link copied. Anyone who opens it can restore this session.')
    } catch (error: unknown) {
      setMessage(messageOf(error))
    }
  }

  const buttonClass =
    'px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors'

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button onClick={saveFile} className={buttonClass} title="Save the whole state to a JSON file">
          Save session
        </button>
        <button
          onClick={() => fileInput.current?.click()}
          className={buttonClass}
          title="Load a session file, replacing the current state"
        >
          Load session
        </button>
        <button onClick={copyShareLink} className={buttonClass} title="Copy a link that restores this session">
          Copy share link
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void loadFile(file)
          }}
        />
      </div>
      {message && <p className="text-xs text-gray-600 max-w-md text-right">{message}</p>}
    </div>
  )
}
