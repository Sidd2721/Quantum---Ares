import { test, expect } from '@playwright/test';

test('guest login creates a disposable demo workspace', async ({ page }) => {
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1', '');
    if (path === '/auth/register') {
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'guest-access',
          refreshToken: 'guest-refresh',
          token_type: 'bearer',
          expires_in: 3600,
          user: { email: 'guest@example.invalid', fullName: 'Guest demo viewer', role: 'USER', is_guest: true },
        }),
      });
    }
    if (path === '/health') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'ok', db: 'ok', fts: 'ok' }) });
    if (path === '/scans') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ scans: [], total: 0, page: 1, limit: 50 }) });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ reports: [], total: 0, patches: [], fixes: [] }) });
  });

  await page.goto('/login');
  await expect(page.getByRole('button', { name: 'Continue as guest' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue as guest' }).click();
  await page.waitForURL('**/dashboard');
  await expect(page.getByText('Recent Sessions')).toBeVisible();
});
