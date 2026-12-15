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
  await expect(signOutButton.first()).toBeVisible();
  await signOutButton.first().click();
  await expect(page).toHaveURL(/\/login$/);
});

test('invited team member can preview and accept an invitation into the assigned role', async ({ page }) => {
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname.replace('/api/v1', '');
    if (path === '/invitations/preview/invite-token-123') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          valid: true,
          status: 'PENDING',
          email: 'teammate@bank.com',
          role: 'VIEWER',
          org_name: 'Bank Security Org',
        }),
      });
    }
    if (path === '/invitations/accept') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'invite-access-token',
          refreshToken: 'invite-refresh-token',
          token_type: 'bearer',
          expires_in: 3600,
          user: { id: 'u2', email: 'teammate@bank.com', fullName: 'Team Viewer', role: 'VIEWER', orgId: 'org1' },
        }),
      });
    }
    if (path === '/auth/me') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'u2', email: 'teammate@bank.com', fullName: 'Team Viewer', role: 'VIEWER', orgId: 'org1' }),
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

  await page.goto('/invite/invite-token-123');
  await expect(page.getByText('Join Bank Security Org')).toBeVisible();
  await expect(page.getByText('VIEWER')).toBeVisible();
  await page.getByLabel('Full name').fill('Team Viewer');
  await page.getByRole('textbox', { name: 'Create password' }).fill('member-password-123');
  await page.getByRole('button', { name: /Accept invitation & enter workspace/i }).click();
  await page.waitForURL('**/dashboard');
});

test('refresh transparently renews expired access token via /auth/refresh when restoring /auth/me', async ({ page }) => {
  let refreshed = false;
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname.replace('/api/v1', '');
    if (path === '/auth/login') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'expired-access-token',
          refreshToken: 'valid-refresh-token',
          token_type: 'bearer',
          expires_in: 3600,
          user: { id: 'u1', email: 'analyst@bank.com', fullName: 'Alex Chen', role: 'ADMIN', orgId: 'org1' },
        }),
      });
    }
    if (path === '/auth/refresh') {
      refreshed = true;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'renewed-access-token',
          accessToken: 'renewed-access-token',
          token_type: 'bearer',
          expires_in: 3600,
        }),
      });
    }
    if (path === '/auth/me') {
      const authHeader = req.headers()['authorization'] || '';
      if (authHeader === 'Bearer expired-access-token') {
        return route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'Token expired' }) });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'u1', email: 'analyst@bank.com', fullName: 'Alex Chen', role: 'ADMIN', orgId: 'org1' }),
      });
    }
    if (path === '/health') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'ok', db: 'ok', fts: 'ok' }) });
    }
    if (path === '/scans') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ scans: [], total: 0, page: 1, limit: 50 }) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ invitations: [], members: [], reports: [], total: 0 }) });
  });

  await page.goto('/login');
  await page.getByLabel('Email address').fill('analyst@bank.com');
  await page.getByRole('textbox', { name: 'Password' }).fill('secure-password');
  await page.getByRole('button', { name: /Sign In/i }).click();
  await page.waitForURL('**/dashboard');

  await page.reload();
  await expect(page).toHaveURL(/\/dashboard$/);
  expect(refreshed).toBe(true);
});
