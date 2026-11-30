/**
 * Type definitions for dataset-related data structures
 * These types mirror the backend API contract from FastAPI/Pydantic models
 */

/**
 * Row data type - each row is a record with dynamic column names
 * Column values can be string, number, boolean, or null
 */
export type RowData = Record<string, string | number | boolean | null>

/**
 * Dataset metadata returned from the backend
 */
export interface Metadata {
  filename: string
  row_count: number
  column_count: number
  columns: string[]
  dtypes: Record<string, string> // Maps column name to pandas dtype string (e.g., "float64", "int64", "object")
}

/**
 * Dataset preview with head and tail rows
 */
export interface Preview {
  head: RowData[] // First 10 rows
  tail: RowData[] // Last 10 rows
}

/**
 * Complete dataset object returned from upload endpoint
 */
export interface Dataset {
  id: string
  metadata: Metadata
  preview: Preview
}

/**
 * Every row of an uploaded dataset, from GET /api/datasets/{id}/full
 */
export interface FullDataset {
  id: string
  columns: string[]
  rows: RowData[]
}

/**
 * API response wrapper for dataset upload
 */
export interface UploadResponse {
  dataset: Dataset
  message: string
}

/**
 * Helper type to identify numeric vs categorical columns
 * Used for axis and encoding selectors
 */
export type ColumnType = 'numeric' | 'categorical'

/**
 * Utility to determine if a dtype string represents a numeric column
 */
export function isNumericDtype(dtype: string): boolean {
  const numericTypes = ['float64', 'float32', 'int64', 'int32', 'int16', 'int8', 'uint64', 'uint32', 'uint16', 'uint8']
  return numericTypes.includes(dtype)
}

/**
 * Utility to get numeric column names from metadata
 */
export function getNumericColumns(metadata: Metadata): string[] {
  return Object.entries(metadata.dtypes)
    .filter(([_, dtype]) => isNumericDtype(dtype))
    .map(([col, _]) => col)
}

/**
 * Utility to get categorical column names from metadata
 */
export function getCategoricalColumns(metadata: Metadata): string[] {
  return Object.entries(metadata.dtypes)
    .filter(([_, dtype]) => !isNumericDtype(dtype))
    .map(([col, _]) => col)
}
