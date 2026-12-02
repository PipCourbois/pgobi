/**
 * Activity event formatting
 *
 * Turns a logged activity event into a short, readable sentence for the activity log UI.
 */

import type {
  ActivityEvent,
  AxisChangePayload,
  BrushSelectionPayload,
  DatasetUploadPayload,
  EncodingChangePayload,
  LabelChangePayload,
  PlotExportPayload,
  TransformChangePayload,
} from '../types/activity'

/** "1 point", "3 points" */
function pluralize(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

/**
 * Describe one activity event in plain language.
 * The payload is narrowed by the event type, which the log guarantees.
 */
export function describeEvent(event: ActivityEvent): string {
  switch (event.type) {
    case 'dataset_upload': {
      const payload = event.payload as DatasetUploadPayload
      return `Uploaded ${payload.filename} (${pluralize(payload.rowCount, 'row')}, ${pluralize(payload.columnCount, 'column')})`
    }
    case 'axis_change': {
      const payload = event.payload as AxisChangePayload
      return `Set ${payload.axis.toUpperCase()} axis to ${payload.column}`
    }
    case 'encoding_change': {
      const payload = event.payload as EncodingChangePayload
      return payload.column === null
        ? `Cleared ${payload.encoding} encoding`
        : `Set ${payload.encoding} encoding to ${payload.column}`
    }
    case 'brush_selection': {
      const payload = event.payload as BrushSelectionPayload
      return `Selected ${pluralize(payload.count, 'point')}`
    }
    case 'brush_clear':
      return 'Cleared brush'
    case 'plot_export': {
      const payload = event.payload as PlotExportPayload
      return `Exported ${payload.plot} as ${payload.format.toUpperCase()}`
    }
    case 'transform_change': {
      const payload = event.payload as TransformChangePayload
      const verb = { add: 'Added', undo: 'Undid', remove: 'Removed' }[payload.action]
      return `${verb} transform ${payload.name}`
    }
    case 'label_change': {
      const payload = event.payload as LabelChangePayload
      return payload.label === null
        ? `Cleared label on row ${payload.rowIndex + 1}`
        : `Labelled row ${payload.rowIndex + 1} "${payload.label}"`
    }
    default:
      return 'Unknown activity'
  }
}
