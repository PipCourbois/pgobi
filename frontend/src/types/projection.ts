/**
 * Types for projection results, mirroring the backend PcaResponse model
 */

export interface PcaResult {
  id: string
  columns: string[]
  explained_variance_ratio: number[]
  loadings: number[][] // one vector per component, one value per column
  scores: number[][] // projected coordinates per row, in dataset row order
}

/**
 * UMAP embedding, mirroring the backend UmapResponse model
 */
export interface UmapResult {
  id: string
  columns: string[]
  n_neighbors: number
  min_dist: number
  embedding: number[][] // 2-D coordinates per row, in dataset row order
}

/**
 * t-SNE embedding, mirroring the backend TsneResponse model
 */
export interface TsneResult {
  id: string
  columns: string[]
  perplexity: number
  embedding: number[][] // 2-D coordinates per row, in dataset row order
  kl_divergence: number // final cost; lower is better
}
