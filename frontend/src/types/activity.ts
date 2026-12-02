/**
 * Type definitions for activity logging
 * Activity events are captured to track user interactions for future AI summarization
 */

/**
 * Activity event types
 * These represent all user interactions we want to track
 */
export type ActivityEventType =
  | 'dataset_upload'
  | 'axis_change'
  | 'encoding_change'
  | 'brush_selection'
  | 'brush_clear'
  | 'plot_export'
  | 'transform_change'
  | 'label_change'

/**
 * Activity event payload structures
 * Each event type has a specific payload shape
 */
export interface DatasetUploadPayload {
  filename: string
  rowCount: number
  columnCount: number
}

export interface AxisChangePayload {
  axis: 'x' | 'y'
  column: string
}

export interface EncodingChangePayload {
  encoding: 'color' | 'size'
  column: string | null // null when encoding is cleared
}

/** A brush logs how many rows it selected, not which rows: the rows are in the brush store */
export interface BrushSelectionPayload {
  count: number
  combine?: 'remove' // set when the selection removed rows from the brushes
}

export interface BrushClearPayload {
  // No additional data needed
}

export interface TransformChangePayload {
  action: 'add' | 'undo' | 'remove'
  name: string // the transformed column's name, e.g. log(Sepal.Length)
}

export interface LabelChangePayload {
  rowIndex: number
  label: string | null // null when the label is cleared
}

export interface PlotExportPayload {
  plot: string
  format: 'svg' | 'png'
}

/**
 * Union type for all possible payloads
 */
export type ActivityEventPayload =
  | DatasetUploadPayload
  | AxisChangePayload
  | EncodingChangePayload
  | BrushSelectionPayload
  | BrushClearPayload
  | PlotExportPayload
  | TransformChangePayload
  | LabelChangePayload

/**
 * Complete activity event structure
 */
export interface ActivityEvent {
  id: string // UUID
  timestamp: number // Unix timestamp (milliseconds)
  type: ActivityEventType
  payload: ActivityEventPayload
}

/**
 * Helper type for creating new events (omits id and timestamp)
 */
export type CreateActivityEventInput = {
  type: ActivityEventType
  payload: ActivityEventPayload
}

/**
 * Activity log structure stored in localStorage
 */
export interface ActivityLog {
  events: ActivityEvent[]
  maxEvents: number // Limit to prevent unbounded growth (default: 1000)
}

/**
 * Exported activity log format (for JSON download)
 */
export interface ExportedActivityLog {
  version: string // Format version for future compatibility
  exportedAt: string // ISO 8601 timestamp
  events: ActivityEvent[]
}
