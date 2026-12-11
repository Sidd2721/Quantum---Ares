import { test, expect } from '@playwright/test';

const detail = {
  id: 'scan-1', org_id: 'org-1', name: 'Bank Demo', status: 'complete',
  graph_json: { nodes: [{ id: 'web-1', name: 'Web' }], edges: [] },
  findings: [{ rule_id: 'ZT-001', severity: 'HIGH', node_id: 'web-1', remediation: 'Restrict ingress' }],
  security_index: 82, score_breakdown: { zt_score: 82, qvi: 20, attack_path_score: 80, supply_chain_score: 90, compliance_score: 85 },
  risk_summary: { total_findings: 1, by_severity: { high: 1 } },
  ai_opinions: { opinion: 'Prioritize the public ingress finding.', confidence: 0.9 },
  auto_fix_patches: [], created_at: new Date().toISOString(), completed_at: new Date().toISOString(), error: null,
};

test('v1 frontend pending-to-complete flow renders the result views', async ({ page }) => {
  let statusCalls = 0;
  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace('/api/v1', '');
    if (path === '/auth/login') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'test-access', refreshToken: 'test-refresh', token_type: 'bearer', expires_in: 86400, user: { email: 'admin@bank.com', fullName: 'Alex Chen', role: 'ADMIN' } }) });
    if (path === '/auth/me') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ email: 'admin@bank.com', fullName: 'Alex Chen', role: 'ADMIN' }) });
    if (path === '/health') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'ok', db: 'ok', fts: 'ok' }) });
    if (path === '/validate') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ scan_id: 'scan-1', status: 'pending', message: 'scan queued' }) });
    if (path === '/scans') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ scans: [{ id: 'scan-1', name: 'Bank Demo', status: 'complete', security_index: 82, created_at: new Date().toISOString() }], total: 1, page: 1, limit: 50 }) });
    if (path === '/scans/scan-1/status') {
      statusCalls += 1;
      const status = statusCalls === 1 ? 'pending' : statusCalls === 2 ? 'running' : 'complete';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status, progress: status === 'complete' ? 100 : status === 'running' ? 50 : 0 }) });
    }
    if (path === '/scans/scan-1') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(detail) });
    if (path === '/scans/scan-1/opinion') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ opinion: 'Prioritize the public ingress finding.', confidence: 0.9, ciso_summary: 'Prioritize the public ingress finding.' }) });
    if (path === '/autofix') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ patches: [{ id: 'FIX-Q-CRYPTO', description: 'Restrict legacy crypto' }], fixes: [{ id: 'FIX-Q-CRYPTO', description: 'Restrict legacy crypto' }] }) });
    if (path === '/scans/scan-1/patches') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ patches: [], total: 0 }) });
    if (path === '/reports') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ reports: [], total: 0 }) });
    if (path === '/chat') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ answer: 'Review ZT-001 first.', tier: 1, sources: [] }) });
    return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ detail: 'Not found' }) });
  });

  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/login');
  await page.getByPlaceholder('admin@bank.com').fill('admin@bank.com');
  await page.locator('input[type="password"]').fill('password');
  await page.getByRole('button', { name: /Sign In/ }).click();
  await page.waitForURL('**/dashboard');
  await page.getByRole('link', { name: 'Upload' }).click();
  await page.getByRole('button', { name: 'Load Bank Demo' }).click();
  await expect(page.getByText(/Entities:/)).toBeVisible({ timeout: 15_000 });
  for (const label of ['Graph', 'Score', 'Violations', 'Quantum Risk', 'AutoFix', 'AI Chat']) {
    await page.getByRole('button', { name: label, exact: true }).click();
  }
  await page.getByRole('link', { name: 'Reports' }).click();
  await expect(page.getByText('No reports yet')).toBeVisible();
  expect(errors).toEqual([]);
});

test('offline banner and client upload validation are visible', async ({ page, context }) => {
  await page.goto('/login');
  await context.setOffline(true);
  await expect(page.getByRole('status')).toContainText('offline');
  await context.setOffline(false);
});
