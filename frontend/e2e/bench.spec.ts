import { test, expect, type Page } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * First-render benchmark: time from adding a scatterplot to the moment every point is drawn.
 * The CSVs come from scripts/make_bench_csv.py and are not committed (see e2e/bench-data).
 */

const here = path.dirname(fileURLToPath(import.meta.url))

/** Limits set before the first run: milliseconds from "Add plot" to every point drawn */
const BENCHMARKS = [
  { rows: 1_000, file: 'bench_1k.csv', maxMs: 300 },
  { rows: 10_000, file: 'bench_10k.csv', maxMs: 1_000 },
] as const

async function loadDataset(page: Page, file: string) {
  await page.goto('/')
  await page.locator('input[accept=".csv"]').setInputFiles(path.join(here, 'bench-data', file))
  await expect(page.getByRole('heading', { name: 'Dataset Information' })).toBeVisible()
}

for (const bench of BENCHMARKS) {
  test(`first render of a scatterplot with ${bench.rows.toLocaleString()} rows`, async ({ page }) => {
    await loadDataset(page, bench.file)

    const start = Date.now()
    await page.getByRole('button', { name: 'Add plot' }).click()
    await page.waitForFunction(
      (expected) => document.querySelectorAll('.scatterplot .point').length >= expected,
      bench.rows,
      { timeout: 60_000 }
    )
    const elapsed = Date.now() - start

    const drawn = await page.locator('.scatterplot .point').count()
    console.log(`${bench.rows} rows: every point drawn in ${elapsed} ms (${drawn} points)`)
    expect(drawn).toBeGreaterThanOrEqual(bench.rows)
    expect(elapsed).toBeLessThanOrEqual(bench.maxMs)
  })
}
