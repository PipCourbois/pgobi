import { test, expect, type Page } from '@playwright/test'
import { FIXTURE_CSV } from './helpers'

/** The 1-D plot kinds that Phase 5 must show on screen, with the label their SVG carries */
const ONE_D_PLOTS = [
  { kind: 'histogram', label: /^Histogram of/ },
  { kind: 'density', label: /^Density of/ },
  { kind: 'box', label: /^Box plot of/ },
  { kind: 'violin', label: /^Violin plot of/ },
] as const

async function loadFixture(page: Page) {
  await page.goto('/')
  await page.locator('input[accept=".csv"]').setInputFiles(FIXTURE_CSV)
  await expect(page.getByRole('heading', { name: 'Dataset Information' })).toBeVisible()
}

for (const plot of ONE_D_PLOTS) {
  test(`a ${plot.kind} plot draws on screen`, async ({ page }) => {
    const pageErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(error.message))

    await loadFixture(page)
    // The add-plot dropdown is the one whose options include every plot kind
    await page.locator(`select:has(option[value="${plot.kind}"])`).selectOption(plot.kind)
    await page.getByRole('button', { name: 'Add plot' }).click()

    const chart = page.getByRole('img', { name: plot.label }).first()
    await chart.scrollIntoViewIfNeeded()
    await expect(chart).toBeVisible()
    // Something was drawn, not just an empty frame
    const drawn = await chart.locator('rect, path, circle, line').count()
    expect(drawn).toBeGreaterThan(0)
    // Keep a picture of each plot next to the run's other test output
    await chart.screenshot({ path: test.info().outputPath(`${plot.kind}.png`) })

    expect(pageErrors).toEqual([])
  })
}
