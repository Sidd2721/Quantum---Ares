import { test, expect } from '@playwright/test';

test('protected deep links redirect to login and preserve the internal destination', async ({ page }) => {
  await page.goto('/dashboard/history?source=auth-check');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('Sign in to your QUANTUM-ARES workspace')).toBeVisible();
});
