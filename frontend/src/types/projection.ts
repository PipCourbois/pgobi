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
