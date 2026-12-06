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

/** Default size of a newly added panel, in grid units (12 columns wide, 30px rows) */
export const DEFAULT_PANEL_SIZE = { w: 6, h: 10 }

/** Plots with axis pickers, brush tools or a column list above them start taller, so the plot itself has room */
const TALL_KINDS: ReadonlySet<PlotKind> = new Set<PlotKind>(['scatterplot', 'parallel', 'splom', 'pca', 'tsne', 'umap', 'projection'])
export const TALL_PANEL_SIZE = { w: 6, h: 16 }

/** The tour has the most controls, a basis table beside the view and an index chart below it */
export const TOUR_PANEL_SIZE = { w: 12, h: 20 }

/** The size a newly added panel of this kind starts at */
export function defaultPanelSize(kind: PlotKind): { w: number; h: number } {
  if (kind === 'tour') return TOUR_PANEL_SIZE
  return TALL_KINDS.has(kind) ? TALL_PANEL_SIZE : DEFAULT_PANEL_SIZE
}

/** Panels added by the "standard layout" button, so the old fixed layout is one click away */
export const STANDARD_LAYOUT: { kind: PlotKind; x: number; y: number; w: number; h: number }[] = [
  { kind: 'scatterplot', x: 0, y: 0, w: 6, h: 16 },
  { kind: 'parallel', x: 6, y: 0, w: 6, h: 16 },
  { kind: 'splom', x: 0, y: 16, w: 6, h: 16 },
  { kind: 'pca', x: 6, y: 16, w: 6, h: 16 },
  { kind: 'tsne', x: 0, y: 32, w: 6, h: 16 },
  { kind: 'umap', x: 6, y: 32, w: 6, h: 16 },
  { kind: 'tour', x: 0, y: 48, ...TOUR_PANEL_SIZE },
]
