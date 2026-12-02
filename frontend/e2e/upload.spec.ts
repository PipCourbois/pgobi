import { test, expect } from '@playwright/test'
import { FIXTURE_CSV } from './helpers'

test('uploading a CSV shows its preview and the workspace', async ({ page }) => {
  await page.goto('/')

  // The page also has a session-file input, so pick the CSV input by its accept attribute
  await page.locator('input[accept=".csv"]').setInputFiles(FIXTURE_CSV)

  await expect(page.getByRole('heading', { name: 'Dataset Information' })).toBeVisible()
  await expect(page.getByText('points.csv', { exact: true })).toBeVisible()
  await expect(page.getByText('200', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add plot' })).toBeVisible()
})
