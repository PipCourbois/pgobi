/**
 * PathControls
 *
 * Records the live tour as a path, plays it back, and shows how long the path is.
 */

import { pathSeconds } from '../../lib/tour/pathPlayback'

interface PathControlsProps {
  recording: boolean
  playing: boolean
  samples: number
  onToggleRecording: () => void
  onPlay: () => void
  onStop: () => void
}

const BUTTON_CLASS =
  'px-3 py-1 border border-gray-300 rounded hover:bg-gray-100 disabled:text-gray-400 disabled:hover:bg-white'

export function PathControls({
  recording,
  playing,
  samples,
  onToggleRecording,
  onPlay,
  onStop,
}: PathControlsProps) {
  const readout = recording
    ? 'Recording…'
    : samples === 0
      ? 'No path recorded'
      : `Path: ${pathSeconds(samples).toFixed(1)} s`

  return (
    <div className="flex flex-wrap items-center gap-2 mb-2 text-sm">
      <button type="button" onClick={onToggleRecording} className={BUTTON_CLASS}>
        {recording ? 'Stop recording' : 'Record path'}
      </button>
      <button
        type="button"
        onClick={onPlay}
        disabled={samples === 0 || recording || playing}
        className={BUTTON_CLASS}
      >
        Play path
      </button>
      {playing && (
        <button type="button" onClick={onStop} className={BUTTON_CLASS}>
          Stop path
        </button>
      )}
      <span className="text-xs text-gray-500">{readout}</span>
    </div>
  )
}
