/**
 * ExportButtons Component
 *
 * Downloads the plot inside a container as SVG or PNG and logs the export.
 *
 * Usage:
 *   const plotRef = useRef<HTMLDivElement>(null)
 *   <ExportButtons containerRef={plotRef} plotName="scatterplot" />
 *   <div ref={plotRef}><Scatterplot /></div>
 */

import { useState, type RefObject } from 'react'
import { useActivityStore } from '../../stores/activityStore'
import { downloadPng, downloadSvg } from '../../lib/export'

interface ExportButtonsProps {
  containerRef: RefObject<HTMLElement>
  plotName: string
}

export function ExportButtons({ containerRef, plotName }: ExportButtonsProps) {
  const logEvent = useActivityStore((state) => state.logEvent)
  const [exportError, setExportError] = useState<string | null>(null)
  const [isExporting, setIsExporting] = useState(false)

  const exportPlot = async (format: 'svg' | 'png') => {
    const svg = containerRef.current?.querySelector('svg')
    if (!svg) {
      setExportError('Nothing to export yet')
      return
    }

    const filename = `pgobi-${plotName}.${format}`
    setIsExporting(true)
    setExportError(null)

    try {
      if (format === 'svg') {
        downloadSvg(svg, filename)
      } else {
        await downloadPng(svg, filename)
      }

      logEvent({
        type: 'plot_export',
        payload: { plot: plotName, format },
      })
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Export failed')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => exportPlot('svg')}
        disabled={isExporting}
        className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-50"
      >
        Export SVG
      </button>
      <button
        type="button"
        onClick={() => exportPlot('png')}
        disabled={isExporting}
        className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-50"
      >
        Export PNG
      </button>
      {exportError && <span className="text-sm text-red-700">{exportError}</span>}
    </div>
  )
}
