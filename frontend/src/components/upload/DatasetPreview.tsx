/**
 * DatasetPreview Component
 *
 * Displays dataset metadata and preview rows (head + tail).
 *
 * Features:
 * - Shows filename, row count, column count
 * - Displays column names and data types
 * - Shows first 10 rows (head)
 * - Shows last 10 rows (tail)
 * - Responsive table layout
 *
 * Usage:
 *   <DatasetPreview metadata={metadata} preview={preview} />
 */

import type { Metadata, Preview } from '../../types/dataset'
import { getNumericColumns, getCategoricalColumns } from '../../types/dataset'

interface DatasetPreviewProps {
  metadata: Metadata
  preview: Preview
}

export default function DatasetPreview({ metadata, preview }: DatasetPreviewProps) {
  const numericColumns = getNumericColumns(metadata)
  const categoricalColumns = getCategoricalColumns(metadata)

  return (
    <div className="space-y-6">
      {/* Metadata Card */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Dataset Information</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm font-medium text-gray-500">Filename</p>
            <p className="mt-1 text-lg font-semibold text-gray-900">{metadata.filename}</p>
          </div>

          <div>
            <p className="text-sm font-medium text-gray-500">Rows</p>
            <p className="mt-1 text-lg font-semibold text-gray-900">
              {metadata.row_count.toLocaleString()}
            </p>
          </div>

          <div>
            <p className="text-sm font-medium text-gray-500">Columns</p>
            <p className="mt-1 text-lg font-semibold text-gray-900">{metadata.column_count}</p>
          </div>
        </div>

        {/* Column Types Summary */}
        <div className="mt-6 pt-6 border-t border-gray-200">
          <h3 className="text-sm font-medium text-gray-500 mb-3">Column Types</h3>
          <div className="flex flex-wrap gap-4">
            <div>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                {numericColumns.length} Numeric
              </span>
            </div>
            <div>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                {categoricalColumns.length} Categorical
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Table - Head */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Preview (First 10 Rows)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {metadata.columns.map((column) => (
                  <th
                    key={column}
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    <div className="flex flex-col">
                      <span>{column}</span>
                      <span className="text-xs text-gray-400 normal-case">
                        {metadata.dtypes[column]}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {preview.head.map((row, rowIndex) => (
                <tr key={rowIndex} className="hover:bg-gray-50">
                  {metadata.columns.map((column) => (
                    <td
                      key={column}
                      className="px-6 py-4 whitespace-nowrap text-sm text-gray-900"
                    >
                      {row[column] !== null && row[column] !== undefined
                        ? String(row[column])
                        : '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Preview Table - Tail */}
      {preview.tail.length > 0 && (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Preview (Last 10 Rows)</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {metadata.columns.map((column) => (
                    <th
                      key={column}
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      <div className="flex flex-col">
                        <span>{column}</span>
                        <span className="text-xs text-gray-400 normal-case">
                          {metadata.dtypes[column]}
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {preview.tail.map((row, rowIndex) => (
                  <tr key={rowIndex} className="hover:bg-gray-50">
                    {metadata.columns.map((column) => (
                      <td
                        key={column}
                        className="px-6 py-4 whitespace-nowrap text-sm text-gray-900"
                      >
                        {row[column] !== null && row[column] !== undefined
                          ? String(row[column])
                          : '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
