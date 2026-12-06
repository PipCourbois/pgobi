/**
 * An SVG filter that makes straight lines wobble, for the hand-drawn (xkcd) theme.
 * Rendered once per page; a themed element uses it with `filter: url(#pgobi-sketchy)`.
 */

export const SKETCHY_FILTER_ID = 'pgobi-sketchy'

export function SketchyFilter() {
  return (
    <svg width={0} height={0} aria-hidden="true" style={{ position: 'absolute' }}>
      <filter id={SKETCHY_FILTER_ID}>
        <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves={2} seed={3} />
        <feDisplacementMap in="SourceGraphic" scale={3} />
      </filter>
    </svg>
  )
}
