/**
 * TourPlot Component
 *
 * Animated grand tour: a scatterplot whose 2-D projection keeps moving between
 * random views of the selected numeric columns.
 *
 * The animation runs in a requestAnimationFrame loop and moves the circles
 * directly with d3, so React does not re-render on every frame.
 *
 * Usage:
 *   <TourPlot dimensions={['temperature', 'humidity', 'pressure']} />
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { useFullRows } from '../../hooks/useFullRows'
import { useEmbeddingBrush } from '../../hooks/useEmbeddingBrush'
import { useEncodedPoints } from '../../hooks/useEncodedPoints'
import { attachEmbeddingBrush, attachPositionBrush, highlightPoints } from '../../lib/embeddingBrush'
import { placeMarker } from '../../lib/glyph'
import { createTourWebgl, type TourPointStyle } from '../../lib/d3/tourWebgl'
import { usesWebgl } from '../../lib/webgl/pointBuffers'
import { useDatasetStore } from '../../stores/datasetStore'
import {
  REFERENCE_FRAME_MS,
  advanceTour,
  climbFrame,
  createSeededRandom,
  jumpTour,
  createTour,
  projectPoints,
  rewindTour,
  stepForElapsed,
  type Frame,
  type TourState,
} from '../../lib/tour/grandTour'
import { scoreProjection, type TourIndex } from '../../lib/tour/indices'
import { TourBasisTable } from './TourBasisTable'
import { IndexHistory } from './IndexHistory'
import { SavedViews } from './SavedViews'
import { PathControls } from './PathControls'
import { appendPathSample, frameAtPlayhead, SAMPLE_INTERVAL_MS } from '../../lib/tour/pathPlayback'
import { nextViewName, viewMatches, type SavedView } from '../../lib/tour/savedViews'
import type { RowData } from '../../types/dataset'
import { useTheme } from '../../hooks/useTheme'
import { plotSurfaceProps } from '../../lib/theme'
import { usePlotSize } from '../../hooks/usePlotSize'
import { MIN_PLOT_HEIGHT } from '../../lib/plotSize'

/**
 * The tour draws in a fixed 500 x 500 coordinate space (its viewBox) and is shown at the size
 * its panel allows, so resizing the panel scales the view without restarting the tour
 */
const SIZE = 500
const FALLBACK_SIZE = { width: SIZE, height: SIZE }
/** Room kept beside the view for the projection basis table */
const BASIS_TABLE_ROOM = 200
const MARGIN = 20
const DEFAULT_SPEED = 0.01
const MIN_SPEED = 0.002
const MAX_SPEED = 0.05
const MIN_DIMENSIONS = 3
const BASIS_REFRESH_MS = 250
/** Readings kept for the index chart: about 75 seconds at the refresh rate */
const INDEX_HISTORY_LENGTH = 300

type TourDirection = 'forward' | 'backward'
/** Random tours pick random targets; guided tours climb toward views the index likes */
type TourMode = 'random' | 'guided'

const INDEX_LABELS: Record<TourIndex, string> = {
  holes: 'Holes',
  centralMass: 'Central mass',
  lda: 'LDA (by class)',
}

interface TourPlotProps {
  dimensions: string[]
  /** Views the user saved for this panel, and a way to save, show or delete them */
  views?: SavedView[]
  onViewsChange?: (views: SavedView[]) => void
}

/** Scale each column to mean 0 and standard deviation 1, so no column dominates */
export function standardizeRows(rows: RowData[], dimensions: string[]): number[][] {
  if (rows.length === 0) return []

  const stats = dimensions.map((dim) => {
    const values = rows.map((row) => Number(row[dim]) || 0)
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length
    const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length
    return { mean, sd: Math.sqrt(variance) || 1 }
  })

  return rows.map((row) =>
    dimensions.map((dim, i) => ((Number(row[dim]) || 0) - stats[i].mean) / stats[i].sd)
  )
}

export function TourPlot({ dimensions, views = [], onViewsChange }: TourPlotProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const theme = useTheme()
  const { roomRef, roomProps, size } = usePlotSize(FALLBACK_SIZE)
  // A square view in the room the basis table leaves beside it
  const side = size ? Math.max(MIN_PLOT_HEIGHT, Math.min(size.height, size.width - BASIS_TABLE_ROOM)) : SIZE
  const preview = useDatasetStore((state) => state.preview)
  const metadata = useDatasetStore((state) => state.metadata)
  const fullRows = useFullRows()

  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(DEFAULT_SPEED)
  const [direction, setDirection] = useState<TourDirection>('forward')
  const [mode, setMode] = useState<TourMode>('random')
  const [index, setIndex] = useState<TourIndex>('holes')
  const [classColumn, setClassColumn] = useState<string | null>(null)
  // Latest projection frame and index score, written every animation frame and read on a timer
  const [basis, setBasis] = useState<Frame | null>(null)
  const basisRef = useRef<Frame | null>(null)
  const [score, setScore] = useState<number | null>(null)
  const scoreRef = useRef<number | null>(null)
  // Counts the frames that produced a score, so the chart records only moving tours
  const scoreSeqRef = useRef(0)
  const [history, setHistory] = useState<number[]>([])
  // A view to place on the next animation frame, set by "Show"
  const restoreRef = useRef<Frame | null>(null)
  // Path recording: frames sampled from the live tour, and the playback clock while a path plays
  const [recording, setRecording] = useState(false)
  const [pathPlaying, setPathPlaying] = useState(false)
  const [pathLength, setPathLength] = useState(0)
  const recordingRef = useRef(false)
  const recordClockRef = useRef(0)
  const pathRef = useRef<Frame[]>([])
  const pathPlaybackRef = useRef<{ elapsedMs: number } | null>(null)
  const { brushedPointIds, brushStyles, handleBrushEnd } = useEmbeddingBrush()
  const encoded = useEncodedPoints()

  // Categorical columns can label the classes for the LDA index
  const categoricalColumns = useMemo(
    () =>
      metadata
        ? Object.entries(metadata.dtypes)
            .filter(([_, dtype]) => dtype === 'object')
            .map(([col, _]) => col)
        : [],
    [metadata]
  )
  const activeClassColumn = classColumn ?? categoricalColumns[0] ?? null

  // Rows, their points and their class labels share one order
  const rows = useMemo(
    () => fullRows ?? (preview ? [...preview.head, ...preview.tail] : []),
    [fullRows, preview]
  )
  const points = useMemo(() => standardizeRows(rows, dimensions), [rows, dimensions])
  const classLabels = useMemo(
    () => (activeClassColumn ? rows.map((row) => String(row[activeClassColumn])) : []),
    [rows, activeClassColumn]
  )

  // The animation loop reads these without restarting when they change
  const playingRef = useRef(playing)
  const speedRef = useRef(speed)
  const directionRef = useRef(direction)
  const modeRef = useRef(mode)
  const indexRef = useRef(index)
  const labelsRef = useRef(classLabels)
  const brushedRef = useRef(brushedPointIds)
  const encodedRef = useRef(encoded)
  const stylesRef = useRef(brushStyles)
  // The brush handler changes when the brush style changes; the animation reads it from here
  // so that a style change does not restart the tour
  const brushEndRef = useRef(handleBrushEnd)
  // Repacks the WebGL point looks after a brush or encoding change; null when points are SVG
  const repaintRef = useRef<(() => void) | null>(null)
  useEffect(() => {
    playingRef.current = playing
    speedRef.current = speed
    brushedRef.current = brushedPointIds
    encodedRef.current = encoded
    stylesRef.current = brushStyles
    brushEndRef.current = handleBrushEnd
    directionRef.current = direction
    modeRef.current = mode
    indexRef.current = index
    labelsRef.current = classLabels
  }, [playing, speed, direction, mode, index, classLabels, brushedPointIds, encoded, brushStyles, handleBrushEnd])

  // Refresh the basis table and index value a few times a second, not on every frame
  useEffect(() => {
    let lastRecordedSeq = scoreSeqRef.current
    const timerId = window.setInterval(() => {
      const latest = scoreRef.current
      setBasis(basisRef.current)
      setScore(latest)
      setPathLength(pathRef.current.length)
      // A paused tour produces no new frames, so it adds no new readings either
      if (latest !== null && scoreSeqRef.current !== lastRecordedSeq) {
        lastRecordedSeq = scoreSeqRef.current
        setHistory((previous) => [...previous, latest].slice(-INDEX_HISTORY_LENGTH))
      }
    }, BASIS_REFRESH_MS)
    return () => window.clearInterval(timerId)
  }, [])

  // Readings from one index are not comparable with another, so the chart starts again
  useEffect(() => {
    setHistory([])
  }, [index, activeClassColumn])

  // Brush or encoding changes recolour the points without restarting the tour
  useEffect(() => {
    if (!svgRef.current) return
    highlightPoints(
      d3.select(svgRef.current).selectAll<SVGPathElement, number[]>('path'),
      brushedPointIds,
      { ...encoded, brushStyles }
    )
    repaintRef.current?.()
  }, [brushedPointIds, encoded, brushStyles])

  useEffect(() => {
    const svgElement = svgRef.current
    if (!svgElement || points.length === 0 || dimensions.length < MIN_DIMENSIONS) return

    // Every projection of a row lies within its own length, so this bounds the view
    const radius = Math.max(...points.map((row) => Math.hypot(...row)))
    const scale = d3.scaleLinear().domain([-radius, radius]).range([MARGIN, SIZE - MARGIN])

    const svg = d3.select(svgElement)
    const currentStyle = (): TourPointStyle => ({
      brushedIds: brushedRef.current,
      brushStyles: stylesRef.current,
      colours: encodedRef.current.colors,
      radii: encodedRef.current.radii,
      glyphs: encodedRef.current.glyphs,
      filled: encodedRef.current.filled,
    })
    // Large datasets draw on one WebGL canvas; if WebGL is unavailable, fall back to SVG paths
    const webgl = usesWebgl(points.length) ? createTourWebgl(svg, SIZE, points.length, currentStyle()) : null
    const circles = webgl
      ? null
      : svg.selectAll<SVGPathElement, number[]>('path').data(points).join('path')
    repaintRef.current = webgl ? () => webgl.setStyle(currentStyle()) : null

    if (circles) {
      highlightPoints(circles, brushedRef.current, { ...encodedRef.current, brushStyles: stylesRef.current })
    }
    // The brush reads each point's current position, so it works while the tour moves
    const onBrush = (indices: number[]) => brushEndRef.current(indices)
    if (webgl) {
      attachPositionBrush(svgElement, [SIZE, SIZE], () => webgl.positions(), onBrush)
    } else if (circles) {
      attachEmbeddingBrush(svgElement, circles, [SIZE, SIZE], onBrush)
    }

    const random = createSeededRandom(Date.now() % 100000)
    // Guided moves end on the frame the index scores best near the current one
    const chooseGuided = (from: Frame) =>
      climbFrame(from, points, (projected) => scoreProjection(indexRef.current, projected, labelsRef.current), random)
    let tour: TourState = createTour(dimensions.length, random)
    let frameId = 0
    let lastTime: number | null = null
    // A path belongs to the columns it was recorded from, so new columns start with no path
    pathRef.current = []
    pathPlaybackRef.current = null
    recordingRef.current = false
    setRecording(false)
    setPathPlaying(false)

    // The step follows the real time between frames, so the pace does not depend on the screen's refresh rate.
    // Paused frames still update lastTime, so resuming does not jump.
    const draw = (time: number) => {
      const elapsed = lastTime === null ? REFERENCE_FRAME_MS : time - lastTime
      lastTime = time
      // A restored view is placed even when paused; a playing path replaces the live tour;
      // otherwise the tour moves only while playing
      let shown: Frame | null = null
      if (restoreRef.current !== null) {
        tour = jumpTour(tour, restoreRef.current)
        restoreRef.current = null
        shown = tour.current
      } else if (pathPlaybackRef.current !== null) {
        pathPlaybackRef.current.elapsedMs += elapsed
        const playhead = frameAtPlayhead(pathRef.current, pathPlaybackRef.current.elapsedMs)
        shown = playhead.frame
        if (playhead.finished) {
          if (playhead.frame !== null) tour = jumpTour(tour, playhead.frame)
          pathPlaybackRef.current = null
          setPathPlaying(false)
        }
      } else if (playingRef.current) {
        const step = stepForElapsed(speedRef.current, elapsed)
        tour =
          directionRef.current === 'forward'
            ? advanceTour(tour, step, random, modeRef.current === 'guided' ? chooseGuided : undefined)
            : rewindTour(tour, step)
        shown = tour.current
        if (recordingRef.current) {
          recordClockRef.current += elapsed
          if (recordClockRef.current >= SAMPLE_INTERVAL_MS) {
            recordClockRef.current -= SAMPLE_INTERVAL_MS
            const appended = appendPathSample(pathRef.current, tour.current)
            pathRef.current = appended.path
            if (appended.full) {
              recordingRef.current = false
              setRecording(false)
            }
          }
        }
      }
      if (shown !== null) {
        basisRef.current = shown
        scoreSeqRef.current += 1
        const projected = projectPoints(points, shown)
        scoreRef.current = scoreProjection(indexRef.current, projected, labelsRef.current)
        if (webgl) {
          webgl.place(projected, scale)
        } else {
          circles?.each(function (_, i) {
            placeMarker(this, scale(projected[i][0]), scale(projected[i][1]))
          })
        }
      }
      frameId = requestAnimationFrame(draw)
    }

    frameId = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(frameId)
      repaintRef.current = null
      webgl?.cleanup()
      svg.selectAll('*').remove()
    }
  }, [points, dimensions])

  const toggleRecording = () => {
    if (recordingRef.current) {
      recordingRef.current = false
      setRecording(false)
      return
    }
    if (pathPlaybackRef.current !== null) return
    // A new recording replaces the old path, and the tour must be moving to record
    pathRef.current = []
    recordClockRef.current = 0
    recordingRef.current = true
    setRecording(true)
    setPlaying(true)
  }

  const playPath = () => {
    if (pathRef.current.length === 0 || recordingRef.current) return
    pathPlaybackRef.current = { elapsedMs: 0 }
    setPathPlaying(true)
  }

  // Stopping returns to the live tour, which resumes from where it was
  const stopPath = () => {
    pathPlaybackRef.current = null
    setPathPlaying(false)
  }

  const saveView = () => {
    const frame = basisRef.current
    if (frame === null || !onViewsChange) return
    onViewsChange([
      ...views,
      { name: nextViewName(views), dimensions, frame, index, score: scoreRef.current },
    ])
  }

  // Showing a view stops the tour on it, so the user can look before pressing Play
  const showView = (view: SavedView) => {
    restoreRef.current = view.frame
    setPlaying(false)
  }

  const deleteView = (name: string) => {
    onViewsChange?.(views.filter((view) => view.name !== name))
  }

  if (dimensions.length < MIN_DIMENSIONS) {
    return (
      <p className="text-gray-600">
        Select at least three numeric columns for the grand tour.
      </p>
    )
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-2 text-sm">
        <button
          type="button"
          onClick={() => setPlaying((isPlaying) => !isPlaying)}
          className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-100"
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <label className="flex items-center gap-2">
          Speed
          <input
            type="range"
            min={MIN_SPEED}
            max={MAX_SPEED}
            step={0.001}
            value={speed}
            onChange={(event) => setSpeed(Number(event.target.value))}
          />
        </label>
        <div className="flex items-center gap-1" role="group" aria-label="Tour direction">
          {(['forward', 'backward'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={direction === option}
              onClick={() => setDirection(option)}
              className={`px-3 py-1 border border-gray-300 rounded ${
                direction === option ? 'bg-gray-200' : 'hover:bg-gray-100'
              }`}
            >
              {option === 'forward' ? 'Forward' : 'Backward'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1" role="group" aria-label="Tour mode">
          {(['random', 'guided'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={mode === option}
              onClick={() => setMode(option)}
              className={`px-3 py-1 border border-gray-300 rounded ${
                mode === option ? 'bg-gray-200' : 'hover:bg-gray-100'
              }`}
            >
              {option === 'random' ? 'Random' : 'Guided'}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2">
          Index
          <select
            value={index}
            onChange={(event) => setIndex(event.target.value as TourIndex)}
            className="border border-gray-300 rounded px-2 py-1"
          >
            {(Object.keys(INDEX_LABELS) as TourIndex[]).map((option) => (
              <option
                key={option}
                value={option}
                disabled={option === 'lda' && categoricalColumns.length === 0}
              >
                {INDEX_LABELS[option]}
              </option>
            ))}
          </select>
        </label>
        {index === 'lda' && activeClassColumn && (
          <label className="flex items-center gap-2">
            Class
            <select
              value={activeClassColumn}
              onChange={(event) => setClassColumn(event.target.value)}
              className="border border-gray-300 rounded px-2 py-1"
            >
              {categoricalColumns.map((column) => (
                <option key={column} value={column}>
                  {column}
                </option>
              ))}
            </select>
          </label>
        )}
        <span className="tabular-nums text-gray-700">
          Index value: {score === null ? '—' : score.toFixed(3)}
        </span>
      </div>
      <PathControls
        recording={recording}
        playing={pathPlaying}
        samples={pathLength}
        onToggleRecording={toggleRecording}
        onPlay={playPath}
        onStop={stopPath}
      />
      <SavedViews
        views={views}
        canSave={basis !== null && onViewsChange !== undefined}
        isShowable={(view) => viewMatches(view, dimensions)}
        onSave={saveView}
        onShow={showView}
        onDelete={deleteView}
      />
      {/* The svg stays mounted while the panel resizes, so the tour keeps running */}
      <div ref={roomRef} className={`${roomProps.className} flex items-start gap-4`} style={roomProps.style}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width={side}
          height={side}
          {...plotSurfaceProps(theme, { className: 'tour shrink-0', framed: true })}
        />
        <TourBasisTable frame={basis} names={dimensions} />
      </div>
      <div className="mt-3">
        <IndexHistory values={history} />
      </div>
    </div>
  )
}
