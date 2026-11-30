/**
 * Dataset API endpoints
 *
 * This module provides functions for interacting with the dataset-related
 * backend endpoints.
 */

import { apiClient } from './client'
import type { FullDataset, UploadResponse } from '../../types/dataset'

/**
 * Upload a CSV file to the backend
 *
 * @param file - The CSV file to upload
 * @returns Promise resolving to the upload response with dataset metadata and preview
 *
 * Backend endpoint: POST /api/datasets
 * Response format:
 * {
 *   dataset: { id, metadata, preview },
 *   message: "Dataset uploaded successfully"
 * }
 */
export async function uploadDataset(file: File): Promise<UploadResponse> {
  // Create FormData for multipart/form-data upload
  const formData = new FormData()
  formData.append('file', file)

  // Make request with multipart/form-data content type
  const response = await apiClient.post<UploadResponse>('/api/datasets', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })

  return response.data
}

/**
 * Fetch every row of an uploaded dataset
 *
 * @param datasetId - ID returned by the upload endpoint
 * @returns Promise resolving to the columns and all rows
 *
 * Backend endpoint: GET /api/datasets/{id}/full
 */
export async function fetchFullDataset(datasetId: string): Promise<FullDataset> {
  const response = await apiClient.get<FullDataset>(`/api/datasets/${datasetId}/full`)
  return response.data
}

/**
 * Future endpoints to add:
 *
 * - GET /api/datasets - List all uploaded datasets
 * - DELETE /api/datasets/{id} - Remove a dataset
 */
