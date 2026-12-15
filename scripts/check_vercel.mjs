import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const source = readFileSync(new URL('./clerk-policy.mjs', import.meta.url), 'utf8')
function generate(environment, key, demo = false) {
  return spawnSync(process.execPath, ['--input-type=module'], {
    input: source + '\nconsole.log(JSON.stringify(config))',
    encoding: 'utf8',
    env: { ...process.env, VERCEL_ENV: environment, VITE_CLERK_PUBLISHABLE_KEY: key, CLERK_DEMO_MODE: String(demo) },
  })
}

function fixture(mode, host) {
  return 'pk_' + mode + '_' + Buffer.from(host + '$').toString('base64url')
}

for (const key of ['', fixture('test', 'test.example.org'), fixture('live', 'bad.example.org; script-src *')]) {
  const result = generate('production', key)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /Set VITE_CLERK_PUBLISHABLE_KEY|Invalid Clerk frontend hostname/)
}

for (const [environment, mode] of [['production', 'live'], ['preview', 'test'], ['preview', '']]) {
  const host = mode + '.example.org'
  const result = generate(environment, mode ? fixture(mode, host) : '')
  assert.equal(result.status, 0, result.stderr)
  const config = JSON.parse(result.stdout)
  assert.deepEqual(config.rewrites, [{ source: '/(.*)', destination: '/index.html' }])
  const headers = new Map(config.headers[0].headers.map(({ key, value }) => [key, value]))
  for (const name of ['Content-Security-Policy', 'Strict-Transport-Security', 'Permissions-Policy',
    'X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy']) {
    assert.ok(headers.get(name), name)
  }
  const scripts = headers.get('Content-Security-Policy').split('; ').find(item => item.startsWith('script-src '))
  assert.equal(scripts.includes('https://' + host), Boolean(mode))
  assert.doesNotMatch(scripts, /unsafe-inline|unsafe-eval|clerk\.accounts\.dev/)
}
const demoHost = 'demo.clerk.accounts.dev'
const demoBuild = generate('production', fixture('test', demoHost), true)
assert.equal(demoBuild.status, 0, demoBuild.stderr)
const policy = JSON.parse(demoBuild.stdout).headers[0].headers.find(h => h.key === 'Content-Security-Policy').value
assert.ok(policy.split('; ').includes("script-src 'self' https://" + demoHost + " https://challenges.cloudflare.com https://*.protect.clerk.com"))
assert.equal(generate('production', fixture('test', demoHost)).status, 1)
assert.equal(generate('production', fixture('test', 'other.example.org'), true).status, 1)
assert.equal(generate('production', '', true).status, 1)

const actual = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
assert.deepEqual(actual.rewrites, [{ source: '/(.*)', destination: '/index.html' }])
const actualHeaders = new Map(actual.headers[0].headers.map(({ key, value }) => [key, value]))
for (const name of ['Content-Security-Policy', 'Strict-Transport-Security', 'Permissions-Policy',
  'X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy']) {
  assert.ok(actualHeaders.get(name), name)
}
const actualCsp = actualHeaders.get('Content-Security-Policy')
assert.equal(typeof actualCsp, 'string')
const actualDirectives = actualCsp.split('; ')
const actualScriptSrc = actualDirectives.find(item => item.startsWith('script-src '))
assert.ok(actualScriptSrc, 'vercel.json CSP must define script-src')
assert.doesNotMatch(actualScriptSrc, /unsafe-inline|unsafe-eval|\*\.clerk\.accounts\.dev/)
const clerkHosts = actualScriptSrc
  .split(/\s+/)
  .slice(1)
  .filter(token => token.startsWith('https://') && token !== 'https://challenges.cloudflare.com' && token !== 'https://*.protect.clerk.com')
assert.ok(clerkHosts.length >= 1, 'vercel.json script-src must include at least one Clerk origin')

const baseline = JSON.parse(generate('preview', fixture('test', clerkHosts[0].replace('https://', ''))).stdout)
const baselineHeaders = new Map(baseline.headers[0].headers.map(({ key, value }) => [key, value]))
for (const [key, value] of baselineHeaders.entries()) {
  if (key !== 'Content-Security-Policy') {
    assert.equal(actualHeaders.get(key), value, `vercel.json header ${key} mismatch`)
  }
}
const baselineNonScript = baselineHeaders.get('Content-Security-Policy').split('; ').filter(d => !d.startsWith('script-src '))
const actualNonScript = actualDirectives.filter(d => !d.startsWith('script-src '))
assert.deepEqual(actualNonScript, baselineNonScript, 'vercel.json non-script CSP directives must match baseline policy')

if (process.env.VERCEL_ENV === 'production' || process.env.VITE_CLERK_PUBLISHABLE_KEY) {
  const { clerkOriginFor } = await import('./clerk-policy.mjs')
  const expectedOrigin = clerkOriginFor()
  if (expectedOrigin) {
    assert.ok(
      actualScriptSrc.split(/\s+/).includes(expectedOrigin),
      `Update the Clerk script-src origin in vercel.json to include ${expectedOrigin} for this deployment key`,
    )
  }
}
console.log('Ten Clerk configuration cases, SPA rewrite and six security headers verified')
