import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))

/** A 200-row CSV with numeric columns x and y and a text column group */
export const FIXTURE_CSV = path.join(here, 'fixtures', 'points.csv')
