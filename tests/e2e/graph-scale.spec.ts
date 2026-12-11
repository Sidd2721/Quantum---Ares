import { test, expect } from '@playwright/test';

const nodes = Array.from({ length: 1000 }, (_, index) => ({ id: `node-${index}`, name: `Service ${index}`, zone: index % 3 === 0 ? 'PUBLIC' : index % 3 === 1 ? 'DMZ' : 'PRIVATE' }));
const detail = {
  id: 'scale-1', org_id: 'org-1', name: '1,000-node scale fixture', status: 'complete',
  graph_json: { nodes, edges: nodes.slice(1).map((node, index) => ({ source: nodes[index].id, target: node.id })) },
  findings: [], security_index: 80, score_breakdown: { zt_score: 80, qvi: 20, attack_path_score: 80, supply_chain_score: 80, compliance_score: 80 },
  risk_summary: {}, ai_opinions: {}, auto_fix_patches: [], created_at: new Date().toISOString(), completed_at: new Date().toISOString(), error: null,
};

test('1000-node graph uses visible batching and remains responsive', async ({ page }) => {
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1', '');
    if (path === '/auth/login') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'scale-access', refreshToken: 'scale-refresh', token_type: 'bearer', expires_in: 86400, user: { email: 'admin@bank.com', fullName: 'Scale User', role: 'ADMIN' } }) });
    if (path === '/auth/me') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ email: 'admin@bank.com', fullName: 'Scale User', role: 'ADMIN' }) });
    if (path === '/health') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'ok', db: 'ok', fts: 'ok' }) });
    if (path === '/scans') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ scans: [{ id: 'scale-1', name: detail.name, status: 'complete', security_index: 80, created_at: detail.created_at }], total: 1, page: 1, limit: 50 }) });
    if (path === '/validate') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ scan_id: 'scale-1', status: 'complete', message: 'scan queued' }) });
    if (path === '/scans/scale-1/status') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'complete', progress: 100 }) });
    if (path === '/scans/scale-1') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(detail) });
    if (path === '/autofix') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ patches: [], fixes: [] }) });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ reports: [], total: 0 }) });
  });

  await page.goto('/login');
  await page.getByPlaceholder('admin@bank.com').fill('admin@bank.com');
  await page.locator('input[type="password"]').fill('password');
  await page.getByRole('button', { name: /Sign In/ }).click();
  await page.waitForURL('**/dashboard');
  await page.getByRole('link', { name: 'Upload' }).click();
  await page.evaluate(() => performance.mark('graph-scale-start'));
  await page.getByRole('button', { name: 'Load Bank Demo' }).click();
  await expect(page.getByText(/Entities: 1000/)).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Graph', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: /1000\/1000 nodes visible/ })).toBeVisible({ timeout: 30_000 });
  const duration = await page.evaluate(() => { performance.mark('graph-scale-end'); return performance.measure('graph-scale', 'graph-scale-start', 'graph-scale-end').duration; });
  console.log(`V28_GRAPH_SCALE_MS=${Math.round(duration)}`);
  expect(duration).toBeLessThan(10_000);
});
