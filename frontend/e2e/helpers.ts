import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))

/** A 200-row CSV with numeric columns x and y and a text column group */
export const FIXTURE_CSV = path.join(here, 'fixtures', 'points.csv')

/** 180 rows in three classes (species) that sit apart in four numeric columns a to d */
export const FIXTURE_CLASSES_CSV = path.join(here, 'fixtures', 'classes.csv')
