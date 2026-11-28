/**
 * useD3Scatterplot Hook
 *
 * Manages D3 scatterplot lifecycle - renders on mount, updates on change.
 * React controls when to render, D3 handles the rendering itself.
 */

import { useEffect, RefObject } from 'react'
import { renderScatterplot } from '../lib/d3/scatterplot'
import type { ScatterplotConfig, DataPoint } from '../types/visualization'

interface UseD3ScatterplotOptions {
  data: DataPoint[]
  config: ScatterplotConfig
}

/**
 * Custom hook to render and manage a D3 scatterplot
 *
 * @param svgRef - React ref to the SVG element
 * @param options - Data and configuration
 */
export function useD3Scatterplot(
  svgRef: RefObject<SVGSVGElement>,
  options: UseD3ScatterplotOptions
) {
  const { data, config } = options

  useEffect(() => {
    if (!svgRef.current || !data || data.length === 0) {
      return
    }

    // Render the scatterplot
    const cleanup = renderScatterplot(svgRef.current, data, config)

    // Cleanup on unmount or when dependencies change
    return cleanup
  }, [svgRef, data, config])
}
