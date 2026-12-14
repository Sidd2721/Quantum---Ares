import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const source = readFileSync(new URL('../vercel.ts', import.meta.url), 'utf8')
function generate(environment, key) {
  return spawnSync(process.execPath, ['--input-type=module'], {
    input: source + '\nconsole.log(JSON.stringify(config))',
    encoding: 'utf8',
    env: { ...process.env, VERCEL_ENV: environment, VITE_CLERK_PUBLISHABLE_KEY: key },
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
console.log('Six Clerk configuration cases, SPA rewrite and six security headers verified')
