import { test, expect, type Page } from '@playwright/test'
import { FIXTURE_CSV } from './helpers'

async function loadFixture(page: Page) {
  await page.goto('/')
  await page.locator('input[accept=".csv"]').setInputFiles(FIXTURE_CSV)
  await expect(page.getByRole('heading', { name: 'Dataset Information' })).toBeVisible()
}

/** Drag across the first scatterplot's brush layer, from its top-left quarter to its centre */
async function brushFirstScatterplot(page: Page) {
  const overlay = page.locator('.scatterplot .brush .overlay').first()
  await expect(overlay).toBeVisible()
  // The plot can sit below the fold; mouse coordinates only reach what is on screen
  await overlay.scrollIntoViewIfNeeded()
  const box = await overlay.boundingBox()
  if (!box) throw new Error('The scatterplot brush layer has no size')
  await page.mouse.move(box.x + box.width * 0.1, box.y + box.height * 0.1)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 10 })
  await page.mouse.up()
}

test('brushing a scatterplot selects points and reports the count', async ({ page }) => {
  await loadFixture(page)
  // The workspace starts empty; the default plot kind is a scatterplot
  await page.getByRole('button', { name: 'Add plot' }).click()
  await expect(page.locator('.scatterplot')).toHaveCount(1)

  await brushFirstScatterplot(page)

  await expect(page.getByText(/point\(s\) brushed/)).toBeVisible()
  await expect(page.getByRole('button', { name: /Reset brushes \(\d+\)/ })).toBeEnabled()
})

test('a brush in one scatterplot shows in another on the same page', async ({ page }) => {
  await loadFixture(page)
  await page.getByRole('button', { name: 'Add plot' }).click()
  await page.getByRole('button', { name: 'Add plot' }).click()
  await expect(page.locator('.scatterplot')).toHaveCount(2)

  await brushFirstScatterplot(page)

  // Both panels' controls summarise the same brush, so they report the same count
  const summaries = page.getByText(/point\(s\) brushed/)
  await expect(summaries).toHaveCount(2)
  const first = await summaries.nth(0).textContent()
  const second = await summaries.nth(1).textContent()
  expect(first).toBe(second)
  expect(first).toMatch(/^\d+ point\(s\) brushed$/)
})
