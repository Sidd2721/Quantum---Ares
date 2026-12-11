import { test, expect } from '@playwright/test';

test('public trust surfaces, 404, glossary, and report verification are usable', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Try the Bank demo/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /90-second tour/ })).toBeVisible();
  await page.goto('/glossary');
  await expect(page.getByRole('heading', { name: /glossary/i })).toBeVisible();
  await page.goto('/methodology');
  await expect(page.getByRole('heading', { name: 'Methodology' })).toBeVisible();
  await page.goto('/verify');
  await expect(page.getByRole('heading', { name: /Verify a QUANTUM-ARES report/ })).toBeVisible();
  await page.goto('/route-that-does-not-exist');
  await expect(page.getByRole('heading', { name: /not in the graph/i })).toBeVisible();
  expect(errors).toEqual([]);
});
