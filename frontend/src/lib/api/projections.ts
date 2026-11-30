/**
 * Projection API endpoints (PCA now; t-SNE and UMAP later)
 */

import { apiClient } from './client'
import type { PcaResult } from '../../types/projection'

export interface PcaRequest {
  datasetId: string
  columns: string[]
  nComponents: number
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
