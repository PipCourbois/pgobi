/**
 * Activity Store - Manages activity event logging with localStorage persistence
 *
 * This store captures all user interactions (uploads, axis changes, brushing, etc.)
 * and persists them to localStorage. These events will be used in the future for
 * AI-powered session summarization.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  ActivityEvent,
  BrushSelectionPayload,
  CreateActivityEventInput,
  ExportedActivityLog,
} from '../types/activity'

interface ActivityState {
  // All logged events
  events: ActivityEvent[]

  // Maximum number of events to keep (prevents unbounded growth)
  maxEvents: number

  // Actions
  logEvent: (input: CreateActivityEventInput) => void
  clearLog: () => void
  exportLog: () => ExportedActivityLog
}

/** The events without the row lists that version 1 brush events stored */
export function withoutBrushRows(events: ActivityEvent[]): ActivityEvent[] {
  return events.map((event) => {
    if (event.type !== 'brush_selection') return event
    const { pointIds: _legacyRows, ...payload } = event.payload as BrushSelectionPayload & { pointIds?: number[] }
    return { ...event, payload }
  })
}

/**
 * Generate a UUID v4
 * Simple implementation for client-side use
 */
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

/**
 * Activity store with localStorage persistence
 *
 * Usage:
 *   const { events, logEvent, clearLog, exportLog } = useActivityStore()
 *
 *   // Log an event:
 *   logEvent({
 *     type: 'dataset_upload',
 *     payload: { filename: 'iris.csv', rowCount: 150, columnCount: 5 }
 *   })
 *
 *   // Export log to JSON file:
 *   const exported = exportLog()
 *   const blob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json' })
 *   // ... trigger download
 */
export const useActivityStore = create<ActivityState>()(
  persist(
    (set, get) => ({
      events: [],
      maxEvents: 1000,

      logEvent: (input: CreateActivityEventInput) =>
        set((state) => {
          const newEvent: ActivityEvent = {
            id: generateUUID(),
            timestamp: Date.now(),
            type: input.type,
            payload: input.payload,
          }

          // Add new event and enforce max limit
          const updatedEvents = [...state.events, newEvent]
          if (updatedEvents.length > state.maxEvents) {
            // Remove oldest events to stay under limit
            updatedEvents.splice(0, updatedEvents.length - state.maxEvents)
          }

          return { events: updatedEvents }
        }),

      clearLog: () => set({ events: [] }),

      exportLog: () => {
        const state = get()
        return {
          version: '1.0',
          exportedAt: new Date().toISOString(),
          events: state.events,
        }
      },
    }),
    {
      name: 'pgobi_activity_log', // localStorage key
      version: 2,
      // Version 1 brush events stored their row lists; drop them so the saved log shrinks
      migrate: (persisted) => {
        const state = persisted as ActivityState
        return { ...state, events: withoutBrushRows(state.events ?? []) }
      },
      storage: {
        getItem: (name) => {
          const str = localStorage.getItem(name)
          return str ? JSON.parse(str) : null
        },
        setItem: (name, value) => {
          localStorage.setItem(name, JSON.stringify(value))
        },
        removeItem: (name) => localStorage.removeItem(name),
      },
    }
  )
)
