import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const css = fs.readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
const blogCss = fs.readFileSync(new URL('../app/blog/blog.module.css', import.meta.url), 'utf8')
const services = fs.readFileSync(new URL('../app/services/ServicesClient.jsx', import.meta.url), 'utf8')
const cmsBindings = fs.readFileSync(new URL('../app/components/CmsPageBindings.jsx', import.meta.url), 'utf8')

function hex(value) {
  const normalized = value.trim().replace('#', '')
  const expanded = normalized.length === 3
    ? normalized.split('').map((character) => character + character).join('')
    : normalized
  return [0, 2, 4].map((offset) => Number.parseInt(expanded.slice(offset, offset + 2), 16) / 255)
}

function luminance(value) {
  return hex(value).map((channel) => channel <= 0.03928
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4)
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0)
}

function contrast(left, right) {
  const [lighter, darker] = [luminance(left), luminance(right)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

function token(name) {
  const match = css.match(new RegExp(`${name}:\\s*(#[a-fA-F0-9]{3,6})`))
  assert.ok(match, `Missing ${name}`)
  return match[1]
}

function tokenInDarkTheme(name) {
  const block = css.match(/\.at-readable-dark,[\s\S]*?\n\}/)?.[0] || ''
  const match = block.match(new RegExp(`${name}:\\s*(#[a-fA-F0-9]{3,6})`))
  assert.ok(match, `Missing dark ${name}`)
  return match[1]
}

test('readability tokens meet WCAG AA for normal text and controls', () => {
  const surface = token('--at-readable-bg')
  assert.ok(contrast(token('--at-readable-fg'), surface) >= 4.5)
  assert.ok(contrast(token('--at-readable-heading'), surface) >= 4.5)
  assert.ok(contrast(token('--at-readable-muted'), surface) >= 4.5)
  assert.ok(contrast(token('--at-readable-link'), surface) >= 4.5)
  assert.ok(contrast(token('--at-readable-primary-fg'), token('--at-readable-primary-bg')) >= 4.5)
  assert.ok(contrast(token('--at-readable-border'), token('--at-readable-bg-strong')) >= 3)
  assert.ok(contrast(token('--at-readable-primary-fg'), token('--at-readable-success-bg')) >= 4.5)
})

test('Blog, Services and CMS rich content opt into readable semantic surfaces', () => {
  assert.match(blogCss, /background: var\(--at-readable-bg\)/)
  assert.match(blogCss, /\.articleBody table/)
  assert.match(blogCss, /\.articleBody ul/)
  assert.match(services, /className="at-readable-surface"/)
  assert.match(services, /className="at-readable-card"/)
  assert.match(cmsBindings, /classList\.add\('at-cms-rich-content'\)/)
  assert.match(css, /\.at-cms-rich-content :is\(h1, h2, h3, h4, h5, h6\)/)
})

test('shared readable surfaces support explicit dark themes without changing the network body theme', () => {
  assert.match(css, /\.at-readable-dark/)
  assert.match(css, /--at-readable-primary-fg: #082f49/)
  assert.ok(contrast(tokenInDarkTheme('--at-readable-fg'), tokenInDarkTheme('--at-readable-bg')) >= 4.5)
  assert.ok(contrast(tokenInDarkTheme('--at-readable-link'), tokenInDarkTheme('--at-readable-bg')) >= 4.5)
  assert.doesNotMatch(css, /\.at-modern-site\s*\{[^}]*background:/s)
  assert.doesNotMatch(css, /\.at-site-shell > main\s*\{[\s\S]*?background:\s*transparent\s*!important/)
})

test('all destination routes continue to share the audited readable destination templates', async () => {
  const { ALL_DESTINATIONS } = await import('../app/destinations/destinationData.js')
  const routeSource = fs.readFileSync(new URL('../app/destinations/[country]/[slug]/page.js', import.meta.url), 'utf8')
  assert.equal(ALL_DESTINATIONS.length, 237)
  assert.match(routeSource, /DestinationTemplate|LucknowDetail|NagarkotDetail/)
  assert.match(routeSource, /ALL_DESTINATIONS\.map/)
})

test('shared navigation switches to its drawer before tablet overflow appears', () => {
  const nav = fs.readFileSync(new URL('../app/components/NavBar.js', import.meta.url), 'utf8')
  assert.match(nav, /@media \(max-width: 900px\)[\s\S]*?\.nav-main-list\s*\{\s*display: none;/)
})
