/**
 * Plot kinds that can be placed on a workspace page
 */

import type { PlotKind } from './workspace'

export const PLOT_LABELS: Record<PlotKind, string> = {
  scatterplot: 'Scatterplot',
  parallel: 'Parallel coordinates',
  splom: 'Scatterplot matrix',
  pca: 'PCA',
  tsne: 't-SNE',
  umap: 'UMAP',
  tour: 'Grand tour',
  projection: 'Projection (PCA, t-SNE or UMAP)',
  histogram: 'Histogram',
  density: 'Density',
  box: 'Box plot',
  violin: 'Violin plot',
  multiples: 'Small multiples',
  correlation: 'Correlation matrix',
  bar: 'Bar chart (text column)',
  mosaic: 'Mosaic plot (two text columns)',
}

export const PLOT_KINDS: PlotKind[] = [
  'scatterplot',
  'parallel',
  'splom',
  'pca',
  'tsne',
  'umap',
  'projection',
  'tour',
  'histogram',
  'density',
  'box',
  'violin',
  'multiples',
  'correlation',
  'bar',
  'mosaic',
]

/** Default size of a newly added panel, in grid units (12 columns wide) */
export const DEFAULT_PANEL_SIZE = { w: 6, h: 10 }

/** Panels added by the "standard layout" button, so the old fixed layout is one click away */
export const STANDARD_LAYOUT: { kind: PlotKind; x: number; y: number; w: number; h: number }[] = [
  { kind: 'scatterplot', x: 0, y: 0, w: 6, h: 10 },
  { kind: 'parallel', x: 6, y: 0, w: 6, h: 10 },
  { kind: 'splom', x: 0, y: 10, w: 6, h: 14 },
  { kind: 'pca', x: 6, y: 10, w: 6, h: 14 },
  { kind: 'tsne', x: 0, y: 24, w: 6, h: 14 },
  { kind: 'umap', x: 6, y: 24, w: 6, h: 14 },
  { kind: 'tour', x: 0, y: 38, w: 6, h: 14 },
]
