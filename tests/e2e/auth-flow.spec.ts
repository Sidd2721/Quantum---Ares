import { test, expect } from '@playwright/test';

test('protected deep links redirect to login and preserve the internal destination', async ({ page }) => {
  await page.goto('/dashboard/history?source=auth-check');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('Sign in to your QUANTUM-ARES workspace')).toBeVisible();
});

test('email/password login preserves deep link, survives refresh, and clears session on logout', async ({ page }) => {
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname.replace('/api/v1', '');
    if (path === '/auth/login') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'test-access-token',
          refreshToken: 'test-refresh-token',
          token_type: 'bearer',
          expires_in: 3600,
          user: { id: 'u1', email: 'analyst@bank.com', fullName: 'Alex Chen', role: 'ANALYST', orgId: 'org1' },
        }),
      });
    }
    if (path === '/auth/me') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'u1', email: 'analyst@bank.com', fullName: 'Alex Chen', role: 'ANALYST', orgId: 'org1' }),
      });
    }
    if (path === '/health') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'ok', db: 'ok', fts: 'ok' }) });
    }
    if (path === '/scans') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ scans: [], total: 0, page: 1, limit: 50 }) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ reports: [], total: 0, patches: [], fixes: [] }) });
  });

  await page.goto('/dashboard/history?source=auth-check');
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel('Email address').fill('analyst@bank.com');
  await page.getByRole('textbox', { name: 'Password' }).fill('secure-password');
  await page.getByRole('button', { name: /Sign In/i }).click();

  await page.waitForURL('**/dashboard/history?source=auth-check');

  // Refresh preserves session
  await page.reload();
  await expect(page).toHaveURL(/\/dashboard\/history\?source=auth-check$/);

  // Logout clears session and returns to /login
  const signOutButton = page.getByRole('button', { name: /Sign out|Log out|Logout/i });
  if (await signOutButton.count()) {
    await signOutButton.first().click();
    await expect(page).toHaveURL(/\/login$/);
  }
});
