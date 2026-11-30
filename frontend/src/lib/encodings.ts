/**
 * Shared encodings for every point plot in the workspace.
 *
 * Colour and size come from a column; glyph and fill can be fixed or driven by a column.
 * Brushing still selects rows the same way, so these settings only change how points look.
 */

export const GLYPHS = ['circle', 'square', 'triangle', 'diamond'] as const
export type Glyph = (typeof GLYPHS)[number]

export interface Encodings {
  colorBy: string | null // categorical column for colour
  sizeBy: string | null // numeric column for size
  glyph: Glyph // shape used when glyphBy is not set
  glyphBy: string | null // categorical column that picks the shape
  filled: boolean // filled or hollow when filledBy is not set
  filledBy: string | null // column that decides filled or hollow
}

export function defaultEncodings(): Encodings {
  return {
    colorBy: null,
    sizeBy: null,
    glyph: 'circle',
    glyphBy: null,
    filled: true,
    filledBy: null,
  }
}

/** A copy of the encodings with the given changes applied */
export function updateEncodings(current: Encodings, changes: Partial<Encodings>): Encodings {
  return { ...current, ...changes }
}
