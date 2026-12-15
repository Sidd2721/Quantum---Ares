import { Buffer } from 'node:buffer'

const key = process.env.VITE_CLERK_PUBLISHABLE_KEY?.trim() || ''
const production = process.env.VERCEL_ENV === 'production'
const demo = process.env.CLERK_DEMO_MODE === 'true'

export function clerkOriginFor(publishableKey = key, { isProduction = production, isDemo = demo } = {}) {
  if (!publishableKey && !isProduction) return ''
  const match = /^pk_(live|test)_([A-Za-z0-9_-]+={0,2})$/.exec(publishableKey)
  if (!match || (isProduction && !isDemo && match[1] !== 'live')) {
    throw new Error('Set VITE_CLERK_PUBLISHABLE_KEY in Vercel. Production requires a live publishable key.')
  }
  const decoded = Buffer.from(match[2], 'base64url').toString('utf8')
  if (!decoded.endsWith('$')) throw new Error('Invalid Clerk publishable key')
  const host = decoded.slice(0, -1)
  if (isProduction && match[1] === 'test' && !host.endsWith('.clerk.accounts.dev')) {
    throw new Error('Invalid Clerk demo hostname')
  }
  if (host.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(host)) {
    throw new Error('Invalid Clerk frontend hostname')
  }
  return 'https://' + host
}

const activeOrigin = clerkOriginFor()
const scripts = ["'self'", activeOrigin, 'https://challenges.cloudflare.com', 'https://*.protect.clerk.com']
const policy = [
  "default-src 'self'",
  "img-src 'self' data: https://img.clerk.com",
  "style-src 'self' 'unsafe-inline'",
  'script-src ' + scripts.filter(Boolean).join(' '),
  "worker-src 'self' blob:",
  "frame-src 'self' https://challenges.cloudflare.com",
  "connect-src 'self' https: https://*.protect.clerk.com:* http://localhost:* http://127.0.0.1:*",
  "font-src 'self' data:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

export const config = {
  rewrites: [{ source: '/(.*)', destination: '/index.html' }],
  headers: [{
    source: '/(.*)',
    headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
      { key: 'Content-Security-Policy', value: policy },
    ],
  }],
}
