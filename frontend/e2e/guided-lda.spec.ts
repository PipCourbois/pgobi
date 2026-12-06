import { test, expect } from '@playwright/test'
import { FIXTURE_CLASSES_CSV } from './helpers'

/** How long to watch the guided tour, and how often to read the index value */
const WATCH_MS = 12_000
const SAMPLE_MS = 1_000
/** The last readings must sit this close together: the tour has levelled off */
const PLATEAU_READINGS = 4
const PLATEAU_RANGE = 0.01

test('a guided tour with the LDA index climbs toward separated classes', async ({ page }) => {
  await page.goto('/')
  await page.locator('input[accept=".csv"]').setInputFiles(FIXTURE_CLASSES_CSV)
  await expect(page.getByRole('heading', { name: 'Dataset Information' })).toBeVisible()

  await page.locator('select:has(option[value="tour"])').selectOption('tour')
  await page.getByRole('button', { name: 'Add plot' }).click()

  const tourPanel = page.locator('.workspace-grid > div').first()
  await tourPanel.scrollIntoViewIfNeeded()
  await tourPanel.getByRole('group', { name: 'Tour mode' }).getByRole('button', { name: 'Guided' }).click()
  // The Index label wraps its dropdown, so the name includes every option; find the dropdown by its options
  await tourPanel.locator('select:has(option[value="lda"])').selectOption('lda')

  const readout = tourPanel.getByText(/^Index value:/)
  const readings: number[] = []
  const start = Date.now()
  while (Date.now() - start < WATCH_MS) {
    await expect(readout).not.toHaveText(/—$/)
    const text = (await readout.textContent()) ?? ''
    readings.push(Number(text.replace('Index value:', '').trim()))
    await page.waitForTimeout(SAMPLE_MS)
  }

  await tourPanel.screenshot({ path: test.info().outputPath('guided-lda.png') })
  console.log(`LDA index readings (one per second): ${readings.map((r) => r.toFixed(3)).join(', ')}`)

  const first = readings[0]
  const last = readings[readings.length - 1]
  const tail = readings.slice(-PLATEAU_READINGS)
  // The index ends above where it began, and its last readings have levelled off
  expect(last).toBeGreaterThan(first)
  expect(Math.max(...tail) - Math.min(...tail)).toBeLessThanOrEqual(PLATEAU_RANGE)
})
