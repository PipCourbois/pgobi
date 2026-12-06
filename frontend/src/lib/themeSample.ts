/**
 * Sample data for the theme preview page: the same rows in every theme, so only the styling differs.
 *
 * Three groups of 60 rows in four columns, made by a seeded generator, so every load looks the same.
 * Rows of group C with a high "a" count as brushed, to show the brush colour.
 */

export const SAMPLE_COLUMNS = ['a', 'b', 'c', 'd'] as const
export const SAMPLE_GROUPS = ['Group A', 'Group B', 'Group C'] as const
const ROWS_PER_GROUP = 60
const SEED = 42
/** Rows of the last group with "a" above this are shown as brushed (about one in eight) */
const BRUSH_THRESHOLD = 2.9

export interface SampleRow {
  index: number
  group: string
  values: Record<string, number>
}

export interface PreviewSample {
  rows: SampleRow[]
  brushed: number[]
}

/** A seeded pseudo-random generator (Park-Miller) returning values in [0, 1) */
function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

/** An approximately normal value with mean 0 and spread 1 (sum of four uniforms) */
function roughNormal(random: () => number): number {
  return (random() + random() + random() + random() - 2) * 1.7
}

function sampleRow(index: number, group: number, random: () => number): SampleRow {
  const a = group * 1.2 + roughNormal(random) * 0.45
  return {
    index,
    group: SAMPLE_GROUPS[group],
    values: {
      a,
      b: a * 0.6 + roughNormal(random) * 0.5,
      c: -group * 0.8 + roughNormal(random) * 0.5,
      d: roughNormal(random),
    },
  }
}

/** The preview's rows and which of them are brushed */
export function previewSample(): PreviewSample {
  const random = seededRandom(SEED)
  const rows = SAMPLE_GROUPS.flatMap((_, group) =>
    Array.from({ length: ROWS_PER_GROUP }, (__, i) => sampleRow(group * ROWS_PER_GROUP + i, group, random))
  )
  const lastGroup = SAMPLE_GROUPS[SAMPLE_GROUPS.length - 1]
  const brushed = rows
    .filter((row) => row.group === lastGroup && row.values.a > BRUSH_THRESHOLD)
    .map((row) => row.index)
  return { rows, brushed }
}
