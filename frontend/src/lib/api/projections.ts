/**
 * Projection API endpoints (PCA now; t-SNE and UMAP later)
 */

import { apiClient } from './client'
import type { PcaResult, TsneResult, UmapResult } from '../../types/projection'

export interface UmapRequest {
  datasetId: string
  columns: string[]
  nNeighbors: number
  minDist: number
}

export interface PcaRequest {
  datasetId: string
  columns: string[]
  nComponents: number
}

export interface TsneRequest {
  datasetId: string
  columns: string[]
  perplexity: number
}

/**
 * Run PCA on the selected numeric columns of an uploaded dataset
 *
 * Backend endpoint: GET /api/datasets/{id}/pca?columns=...&n_components=...
 */
export async function fetchPca({ datasetId, columns, nComponents }: PcaRequest): Promise<PcaResult> {
  const response = await apiClient.get<PcaResult>(`/api/datasets/${datasetId}/pca`, {
    params: {
      columns: columns.join(','),
      n_components: nComponents,
    },
  })
  return response.data
}

/**
 * Run UMAP on the selected numeric columns of an uploaded dataset
 *
 * Backend endpoint: GET /api/datasets/{id}/umap?columns=...&n_neighbors=...&min_dist=...
 */
export async function fetchUmap({ datasetId, columns, nNeighbors, minDist }: UmapRequest): Promise<UmapResult> {
  const response = await apiClient.get<UmapResult>(`/api/datasets/${datasetId}/umap`, {
    params: {
      columns: columns.join(','),
      n_neighbors: nNeighbors,
      min_dist: minDist,
    },
  })
  return response.data
}

/**
 * Run t-SNE on the selected numeric columns of an uploaded dataset
 *
 * Backend endpoint: GET /api/datasets/{id}/tsne?columns=...&perplexity=...
 */
export async function fetchTsne({ datasetId, columns, perplexity }: TsneRequest): Promise<TsneResult> {
  const response = await apiClient.get<TsneResult>(`/api/datasets/${datasetId}/tsne`, {
    params: {
      columns: columns.join(','),
      perplexity,
    },
  })
  return response.data
}
