import { test, expect, type Page, type CDPSession } from '@playwright/test'
import { FIXTURE_CSV, FIXTURE_CLASSES_CSV } from './helpers'

/** Cycles run before measuring, so caches and first-time code are not counted as leaks */
const WARM_UP_CYCLES = 3
const MEASURED_CYCLES = 10
/** Heap growth allowed across the measured cycles, in bytes */
const MAX_GROWTH_BYTES = 10 * 1024 * 1024

async function heapAfterGc(page: Page, cdp: CDPSession): Promise<number> {
  await cdp.send('HeapProfiler.collectGarbage')
  return page.evaluate(() => (performance as Performance & { memory: { usedJSHeapSize: number } }).memory.usedJSHeapSize)
}

async function loadDataset(page: Page, csv: string) {
  await page.locator('input[accept=".csv"]').setInputFiles(csv)
  await expect(page.getByRole('heading', { name: 'Dataset Information' })).toBeVisible()
}

async function addAndRemoveScatterplot(page: Page) {
  await page.getByRole('button', { name: 'Add plot' }).click()
  await expect(page.locator('.scatterplot').first()).toBeVisible()
  // Remove the panel from its header; a brush-mode "Remove" button also sits inside the panel
  await page.locator('.panel-drag-handle').last().getByRole('button', { name: 'Remove' }).click()
  await expect(page.locator('.scatterplot')).toHaveCount(0)
}

test('repeated plot add/remove and dataset switches do not grow the JS heap', async ({ page }) => {
  await page.goto('/')
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('HeapProfiler.enable')

  await loadDataset(page, FIXTURE_CSV)
  for (let cycle = 0; cycle < WARM_UP_CYCLES; cycle++) await addAndRemoveScatterplot(page)
  const before = await heapAfterGc(page, cdp)

  for (let cycle = 0; cycle < MEASURED_CYCLES; cycle++) {
    await addAndRemoveScatterplot(page)
    if (cycle % 2 === 0) {
      // Switching dataset swaps out every plot's data
      await page.getByRole('button', { name: 'New Dataset' }).click()
      await loadDataset(page, cycle % 4 === 0 ? FIXTURE_CLASSES_CSV : FIXTURE_CSV)
    }
  }
  const after = await heapAfterGc(page, cdp)

  const growth = after - before
  console.log(`JS heap after gc: ${(before / 1048576).toFixed(1)} MB before, ${(after / 1048576).toFixed(1)} MB after (${(growth / 1048576).toFixed(1)} MB growth)`)
  expect(growth).toBeLessThanOrEqual(MAX_GROWTH_BYTES)
})
