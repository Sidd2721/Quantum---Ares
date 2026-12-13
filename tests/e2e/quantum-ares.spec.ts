import { test, expect } from '@playwright/test';

test('bank demo renders graph, score, AutoFix delta and signed PDF download', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });

  await page.goto('/login');
  await page.getByPlaceholder('admin@bank.com').fill('admin@bank.com');
  await page.locator('input[type="password"]').fill('password');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.waitForURL('**/dashboard');
  await page.getByRole('link', { name: 'Upload' }).click();
  await page.getByRole('button', { name: 'Load Bank Demo' }).click();
  await expect(page.getByText(/Entities:/)).toBeVisible({ timeout: 15_000 });

  await page.getByRole('button', { name: '3D Graph', exact: true }).click();
  await expect(page.locator('.qa-three-d-graph canvas')).toBeVisible();
  await expect(page.locator('.qa-three-d-graph-flow-legend')).toContainText('DATA FLOW');
  await expect(page.getByRole('heading', { name: 'Follow the flow. Find the break.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reset', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Zoom in' })).toBeVisible();
  await page.getByRole('button', { name: 'Labels' }).click();
  await expect(page.getByRole('button', { name: 'Labels' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Orbiting' }).click();
  await expect(page.getByRole('button', { name: 'Paused' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();

  await page.getByRole('button', { name: 'Graph', exact: true }).click();
  await expect(page.getByTestId('graph-canvas')).toBeVisible();
  await page.getByRole('button', { name: 'Score', exact: true }).click();
  await expect(page.getByText('Individual Scores')).toBeVisible();

  await page.getByRole('button', { name: 'AutoFix', exact: true }).click();
  await page.getByLabel('Select an AutoFix').selectOption('FIX-Q-CRYPTO');
  await page.getByRole('button', { name: 'Simulate fix' }).click();
  await expect(page.getByTestId('autofix-delta')).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download Report' }).click();
  await expect((await download).suggestedFilename()).toMatch(/quantum-ares-.*\.pdf/);
  expect(errors).toEqual([]);
});
