/**
 * FileUpload Component
 *
 * Features:
 * - Drag-and-drop file upload
 * - Click to browse file alternative
 * - CSV file validation
 * - Loading and error states
 * - Activity logging
 *
 * Usage:
 *   <FileUpload />
 */

import { useState, useRef, DragEvent, ChangeEvent } from 'react'
import { useDatasetUpload } from '../../hooks/useDatasetUpload'
import { Spinner } from '../common/Spinner'

export default function FileUpload() {
  const [isDragActive, setIsDragActive] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { mutate: uploadDataset, isPending, error } = useDatasetUpload()

  /**
   * Validate file is CSV
   */
  const validateFile = (file: File): boolean => {
    // Check file extension
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setValidationError('Please upload a CSV file (.csv extension)')
      return false
    }

    // Check MIME type (not always reliable, but adds extra validation)
    if (file.type && !['text/csv', 'application/vnd.ms-excel', 'text/plain'].includes(file.type)) {
      setValidationError('Invalid file type. Please upload a CSV file.')
      return false
    }

    // Check file size (max 50MB)
    const maxSize = 50 * 1024 * 1024 // 50MB in bytes
    if (file.size > maxSize) {
      setValidationError('File is too large. Maximum size is 50MB.')
      return false
    }

    setValidationError(null)
    return true
  }

  /**
   * Handle file upload
   */
  const handleFileUpload = (file: File) => {
    if (!validateFile(file)) {
      return
    }

    uploadDataset(file)
  }

  /**
   * Handle drag enter
   */
  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(true)
  }

  /**
   * Handle drag leave
   */
  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(false)
  }

  /**
   * Handle drag over (required to allow drop)
   */
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
  }

  /**
   * Handle drop
   */
  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(false)

    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      const file = files[0]
      handleFileUpload(file)
    }
  }

  /**
   * Handle file input change
   */
  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      const file = files[0]
      handleFileUpload(file)
    }
  }

  /**
   * Trigger file input click
   */
  const handleClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div
        className={`
          border-2 border-dashed rounded-lg p-12 text-center cursor-pointer
          transition-colors duration-200
          ${isDragActive ? 'drag-active' : 'border-gray-300 hover:border-gray-400'}
          ${isPending ? 'opacity-50 cursor-not-allowed' : ''}
        `}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileInputChange}
          className="hidden"
          disabled={isPending}
        />

        {/* Upload icon */}
        <svg
          className="mx-auto h-12 w-12 text-gray-400"
          stroke="currentColor"
          fill="none"
          viewBox="0 0 48 48"
          aria-hidden="true"
        >
          <path
            d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Instructions */}
        <div className="mt-4">
          {isPending ? (
            <div className="flex flex-col items-center">
              <Spinner size="lg" className="text-blue-600" />
              <p className="text-lg font-medium text-gray-900 mt-4">Uploading...</p>
            </div>
          ) : (
            <>
              <p className="text-lg font-medium text-gray-900">
                Drop your CSV file here, or click to browse
              </p>
              <p className="mt-1 text-sm text-gray-600">
                Maximum file size: 50MB
              </p>
            </>
          )}
        </div>
      </div>

      {/* Validation Error */}
      {validationError && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-800">{validationError}</p>
        </div>
      )}

      {/* Upload Error */}
      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm font-medium text-red-800">Upload failed</p>
          <p className="text-sm text-red-700 mt-1">
            {error instanceof Error ? error.message : 'An unexpected error occurred'}
          </p>
        </div>
      )}
    </div>
  )
}
