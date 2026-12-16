import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const frontendRoot = new URL('../', import.meta.url)

test('local frontend dev server is pinned to port 3000', () => {
  const packageJson = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(packageJson.scripts.dev, 'next dev -p 3000')
})

test('login verifies browser storage before redirecting', () => {
  const source = fs.readFileSync(new URL('../app/login/LoginClient.jsx', import.meta.url), 'utf8')
  assert.match(source, /localStorage\.getItem\("token"\) === data\.token/)
  assert.match(source, /tokenStored/)
})

test('login uses NEXT_PUBLIC_API_URL with production fallback', () => {
  const source = fs.readFileSync(new URL('../app/login/LoginClient.jsx', import.meta.url), 'utf8')
  assert.match(source, /NEXT_PUBLIC_API_URL/)
  assert.match(source, /https:\/\/service-marketplace-backend\.onrender\.com/)
  assert.match(source, /fetch\(`\$\{API\}\/api\/auth\/login`/)
})

test('production backend CORS configuration allows localhost 3000', () => {
  const source = fs.readFileSync(new URL('../../backend/index.js', import.meta.url), 'utf8')
  assert.match(source, /"http:\/\/localhost:3000"/)
  assert.doesNotMatch(source, /http:\/\/localhost:3001\s*[",]/)
})
