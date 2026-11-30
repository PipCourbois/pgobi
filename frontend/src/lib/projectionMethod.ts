/**
 * Projection method for a projection panel: PCA, t-SNE or UMAP.
 *
 * The method is stored in the panel's settings. Anything missing or unknown
 * falls back to PCA, the fastest of the three.
 */

export const PROJECTION_METHODS = ['pca', 'tsne', 'umap'] as const

export type ProjectionMethod = (typeof PROJECTION_METHODS)[number]

const DEFAULT_METHOD: ProjectionMethod = 'pca'

export const PROJECTION_METHOD_LABELS: Record<ProjectionMethod, string> = {
  pca: 'PCA',
  tsne: 't-SNE',
  umap: 'UMAP',
}

/** The method a projection panel shows, read from its settings */
export function projectionMethodOf(settings: Record<string, unknown>): ProjectionMethod {
  const stored = settings.method
  const isKnown = PROJECTION_METHODS.some((method) => method === stored)
  return isKnown ? (stored as ProjectionMethod) : DEFAULT_METHOD
}
