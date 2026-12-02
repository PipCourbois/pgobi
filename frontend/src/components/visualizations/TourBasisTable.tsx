/**
 * TourBasisTable
 *
 * Shows the grand tour's current projection basis: how much each data column
 * contributes to the horizontal (X) and vertical (Y) axes of the view.
 */

import { frameLoadings, type Frame } from '../../lib/tour/grandTour'

interface TourBasisTableProps {
  frame: Frame | null
  names: string[]
}

export function TourBasisTable({ frame, names }: TourBasisTableProps) {
  // A basis from before the columns changed has a different length; show nothing until it catches up
  if (frame === null || frame[0].length !== names.length) return null

  const rows = frameLoadings(frame, names)

  return (
    <div className="max-h-[500px] overflow-y-auto">
      <table className="text-xs border-collapse" aria-label="Projection basis">
      <caption className="text-left font-semibold mb-1">Projection basis</caption>
      <thead>
        <tr className="text-left text-gray-600">
          <th className="pr-3 pb-1 font-normal">Column</th>
          <th className="pr-3 pb-1 font-normal">X axis</th>
          <th className="pb-1 font-normal">Y axis</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.name}>
            <td className="pr-3">{row.name}</td>
            <td className="pr-3 tabular-nums">{row.x.toFixed(2)}</td>
            <td className="tabular-nums">{row.y.toFixed(2)}</td>
          </tr>
        ))}
      </tbody>
      </table>
    </div>
  )
}
