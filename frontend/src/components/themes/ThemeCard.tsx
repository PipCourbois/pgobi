/**
 * One theme on the preview page: summary tiles, a scatterplot and parallel coordinates,
 * drawn by the real plot renderers with this theme, plus its WCAG contrast figures.
 */

import { useEffect, useMemo, useRef } from 'react'
import { renderScatterplot } from '../../lib/d3/scatterplot'
import { renderParallelCoordinates } from '../../lib/d3/parallelCoordinates'
import type { BrushStyle } from '../../lib/brushes'
import type { Theme } from '../../lib/theme'
import type { ThemePreset } from '../../lib/themePresets'
import { SAMPLE_COLUMNS, SAMPLE_GROUPS, type PreviewSample } from '../../lib/themeSample'
import { contrastRatio, GRAPHIC_CONTRAST_AA, TEXT_CONTRAST_AA } from '../../lib/contrast'
import { SKETCHY_FILTER_ID } from './sketchyFilter'

const PLOT_WIDTH = 420
const PLOT_HEIGHT = 300
const SCATTER_MARGIN = { top: 16, right: 16, bottom: 48, left: 52 }

interface ThemeCardProps {
  preset: ThemePreset
  sample: PreviewSample
}

/** Every brushed row takes the theme's brush colour, as a new brush would */
function brushStylesFor(theme: Theme, brushed: number[]): Map<number, BrushStyle> {
  const style: BrushStyle = { colour: theme.colours.brushed, shape: 'circle', filled: true }
  return new Map(brushed.map((index) => [index, style]))
}

function useScatterplot(theme: Theme, sample: PreviewSample) {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (!ref.current) return
    const data = sample.rows.map((row) => ({ index: row.index, x: row.values.a, y: row.values.b, color: row.group }))
    return renderScatterplot(ref.current, data, {
      theme,
      width: PLOT_WIDTH,
      height: PLOT_HEIGHT,
      margin: SCATTER_MARGIN,
      xAxis: { column: 'a', label: 'a', scale: 'linear' },
      yAxis: { column: 'b', label: 'b', scale: 'linear' },
      colorEncoding: { column: 'group', type: 'categorical' },
      pointRadius: 4,
      pointOpacity: 0.8,
      brushedPointIds: sample.brushed,
      brushStyles: brushStylesFor(theme, sample.brushed),
    })
  }, [theme, sample])
  return ref
}

function useParallelCoordinates(theme: Theme, sample: PreviewSample) {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (!ref.current) return
    const data = sample.rows.map((row) => ({ index: row.index, values: row.values, color: row.group }))
    return renderParallelCoordinates(ref.current, data, {
      theme,
      dimensions: [...SAMPLE_COLUMNS],
      brushedIndices: sample.brushed,
      brushStyles: brushStylesFor(theme, sample.brushed),
      colorColumn: 'group',
    })
  }, [theme, sample])
  return ref
}

function SummaryTile({ theme, label, value }: { theme: Theme; label: string; value: string }) {
  return (
    <div className="rounded px-4 py-3" style={{ border: `1px solid ${theme.colours.panelBorder}` }}>
      <div style={{ fontSize: theme.fonts.label, color: theme.colours.textMuted }}>{label}</div>
      <div
        style={{
          fontSize: theme.fonts.headline,
          fontWeight: Number(theme.fonts.titleWeight) >= 600 ? 700 : 500,
          color: theme.colours.textStrong,
          lineHeight: 1.2,
        }}
      >
        {value}
      </div>
    </div>
  )
}

/** One contrast figure with a pass or warning mark */
function ContrastFigure({ label, ratio, needed }: { label: string; ratio: number; needed: number }) {
  const passes = ratio >= needed
  return (
    <span className={passes ? 'text-gray-600' : 'text-amber-700 font-medium'}>
      {label} {ratio.toFixed(1)}:1 {passes ? '✓' : `⚠ below ${needed}:1`}
    </span>
  )
}

function ContrastNotes({ theme }: { theme: Theme }) {
  const { background } = theme.colours
  const groupContrast = Math.min(
    ...theme.categorical.slice(0, SAMPLE_GROUPS.length).map((colour) => contrastRatio(colour, background))
  )
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
      <span className="text-gray-500">WCAG 2.2 AA contrast:</span>
      <ContrastFigure label="text" ratio={contrastRatio(theme.colours.textMuted, background)} needed={TEXT_CONTRAST_AA} />
      <ContrastFigure label="points" ratio={contrastRatio(theme.colours.point, background)} needed={GRAPHIC_CONTRAST_AA} />
      <ContrastFigure label="group colours" ratio={groupContrast} needed={GRAPHIC_CONTRAST_AA} />
    </p>
  )
}

export function ThemeCard({ preset, sample }: ThemeCardProps) {
  const { theme } = preset
  const scatterRef = useScatterplot(theme, sample)
  const parallelRef = useParallelCoordinates(theme, sample)
  const brushedShare = useMemo(
    () => `${sample.brushed.length} (${Math.round((100 * sample.brushed.length) / sample.rows.length)}%)`,
    [sample]
  )

  return (
    <section id={`theme-${preset.id}`} aria-labelledby={`theme-${preset.id}-title`} className="scroll-mt-36">
      <header className="mb-3 flex items-baseline gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-900 text-lg font-bold text-white">
          {preset.letter}
        </span>
        <div>
          <h2 id={`theme-${preset.id}-title`} className="text-xl font-semibold text-gray-900">
            {theme.name}
          </h2>
          <p className="text-sm text-gray-600">
            {preset.summary} <span className="text-gray-500">Good for: {preset.goodFor}</span>
          </p>
        </div>
      </header>

      <div
        className="theme-canvas rounded-lg p-5 shadow-sm"
        style={{
          background: theme.colours.background,
          color: theme.colours.text,
          fontFamily: theme.fonts.family,
          border: `1px solid ${theme.colours.panelBorder}`,
        }}
      >
        <div style={theme.sketchy ? { filter: `url(#${SKETCHY_FILTER_ID})` } : undefined}>
          <div className="mb-4 grid grid-cols-3 gap-3">
            <SummaryTile theme={theme} label="Rows" value={String(sample.rows.length)} />
            <SummaryTile theme={theme} label="Groups" value={String(SAMPLE_GROUPS.length)} />
            <SummaryTile theme={theme} label="Brushed" value={brushedShare} />
          </div>
          <div className="flex flex-wrap gap-4">
            <svg ref={scatterRef} width={PLOT_WIDTH} height={PLOT_HEIGHT} role="img" aria-label={`Scatterplot in the ${theme.name} theme`} />
            <svg
              ref={parallelRef}
              width={PLOT_WIDTH}
              height={PLOT_HEIGHT}
              style={{ width: PLOT_WIDTH, height: PLOT_HEIGHT }}
              role="img"
              aria-label={`Parallel coordinates in the ${theme.name} theme`}
            />
          </div>
        </div>
      </div>
      <div className="mt-2">
        <ContrastNotes theme={theme} />
      </div>
    </section>
  )
}
