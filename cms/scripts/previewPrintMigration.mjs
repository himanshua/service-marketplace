import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const SITE_KEY = 'print'
export const PAGE_KEY = 'print-store'

const PRINT_SOURCE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'frontend', 'app', 'print')

function parseQuotedPairs(source, blockName) {
  const match = source.match(new RegExp(`export const ${blockName} = \\[([\s\S]*?)\\];`))
  if (!match) return []
  return [...match[1].matchAll(/\[\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\]/g)].map(([, label, text]) => ({ label, text }))
}

function parseTopLevelObjects(source, exportName) {
  const startMatch = source.match(new RegExp(`export const ${exportName} = \\[`))
  if (!startMatch) return []
  let index = startMatch.index + startMatch[0].length
  let depth = 0
  let objectStart = -1
  const objects = []

  for (; index < source.length; index += 1) {
    const char = source[index]
    if (char === '{') {
      if (depth === 0) objectStart = index
      depth += 1
    } else if (char === '}') {
      depth -= 1
      if (depth === 0 && objectStart >= 0) {
        objects.push(source.slice(objectStart, index + 1))
        objectStart = -1
      }
    }
  }
  return objects
}

function field(block, name) {
  const match = block.match(new RegExp(`${name}:\\s*"([^"]*)"`))
  return match?.[1] || ''
}

export function buildPrintMigrationPreview() {
  const printDataPath = path.join(PRINT_SOURCE, 'printData.js')
  const storePath = path.join(PRINT_SOURCE, 'PrintStoreClient.jsx')
  const printData = fs.readFileSync(printDataPath, 'utf8')
  const storeSource = fs.readFileSync(storePath, 'utf8')

  const products = parseTopLevelObjects(printData, 'products').map((block) => ({
    slug: field(block, 'slug'),
    name: field(block, 'name'),
    theme: field(block, 'theme'),
    description: field(block, 'description'),
    image: field(block, 'image'),
  })).filter((item) => item.slug && item.name)

  const zodiac = [
    { label: 'Mesh (Aries)', text: 'Bright Red Rose' },
    { label: 'Vrishabha (Taurus)', text: 'White Rose' },
    { label: 'Mithun (Gemini)', text: 'Peach or Multi-colored Rose' },
    { label: 'Karka (Cancer)', text: 'Pure White Rose' },
    { label: 'Simha (Leo)', text: 'Orange or Golden Rose' },
    { label: 'Kanya (Virgo)', text: 'Light Pink or Peach Rose' },
    { label: 'Tula (Libra)', text: 'Pink Rose' },
    { label: 'Vrishchika (Scorpio)', text: 'Dark Red or Maroon Rose' },
    { label: 'Dhanu (Sagittarius)', text: 'Yellow Rose' },
    { label: 'Makar (Capricorn)', text: 'Dark Purple or Blue Rose' },
    { label: 'Kumbha (Aquarius)', text: 'Blue or Lavender Rose' },
    { label: 'Meen (Pisces)', text: 'Yellow or Light Pink Rose' },
  ]

  const heroSubtitleMatch = storeSource.match(/heroContent\?\.subtitle \|\| "([^"]+)"/)
  const heroTitleMatch = storeSource.match(/heroContent\?\.title \|\| "([^"]+)"/)
  const catalogTitleMatch = storeSource.match(/catalogContent\?\.title \|\| "([^"]+)"/)
  const catalogSubtitleMatch = storeSource.match(/catalogContent\?\.subtitle \|\| "([^"]+)"/)
  const featuredTitleMatch = storeSource.match(/featuredContent\?\.title \|\| "([^"]+)"/)
  const featuredSubtitleMatch = storeSource.match(/featuredContent\?\.subtitle \|\| "([^"]+)"/)
  const pricingTitleMatch = storeSource.match(/pricingContent\?\.title \|\| "([^"]+)"/)
  const orderTitleMatch = storeSource.match(/orderProcessContent\?\.title \|\| "([^"]+)"/)
  const zodiacTitleMatch = storeSource.match(/zodiacContent\?\.title \|\| "([^"]+)"/)
  const zodiacSubtitleMatch = storeSource.match(/zodiacContent\?\.subtitle \|\| "([^"]+)"/)

  const records = [
    {
      siteKey: SITE_KEY,
      pageKey: PAGE_KEY,
      sectionKey: 'hero',
      status: 'draft',
      visible: true,
      title: heroTitleMatch?.[1] || 'Browse photo frames, wall prints, gift posters, and vehicle windshield banners.',
      subtitle: heroSubtitleMatch?.[1] || 'Browse ready-made catalog designs or upload your own image. Choose frame / no frame, photo paper or PP vinyl, and order custom wall prints, gift posters, or car and truck windshield banners for pickup or delivery.',
      ctaLabel: 'Browse catalog',
      ctaHref: '#catalog',
      ctaExternal: false,
      fallbackImageSrc: '/images/terraprintstudio1-social.jpg',
      sortOrder: 0,
      items: [
        { label: 'Photo frames', text: '', sortOrder: 0 },
        { label: 'Vehicle windshield banners', text: '', sortOrder: 1 },
        { label: 'Devotional prints', text: '', sortOrder: 2 },
        { label: 'Floral collections', text: '', sortOrder: 3 },
      ],
    },
    {
      siteKey: SITE_KEY,
      pageKey: PAGE_KEY,
      sectionKey: 'featured-print',
      status: 'draft',
      visible: true,
      title: 'Aapki Yaad Photo Frame Studio',
      subtitle: featuredSubtitleMatch?.[1] || 'Family, baby, wedding, pet, and gift photo prints with premium frame options.',
      fallbackImageSrc: '',
      sortOrder: 1,
      items: [],
    },
    {
      siteKey: SITE_KEY,
      pageKey: PAGE_KEY,
      sectionKey: 'product-catalog',
      status: 'draft',
      visible: true,
      title: catalogTitleMatch?.[1] || 'Ready-made print products',
      subtitle: catalogSubtitleMatch?.[1] || 'Browse the starter catalog before customizing size, frame, and paper.',
      sortOrder: 2,
      items: products.map((product, index) => ({
        label: product.name,
        text: product.description,
        linkLabel: 'View protected preview',
        linkHref: `/print/${product.slug}`,
        sortOrder: index,
      })),
    },
    {
      siteKey: SITE_KEY,
      pageKey: PAGE_KEY,
      sectionKey: 'pricing',
      status: 'draft',
      visible: true,
      title: pricingTitleMatch?.[1] || 'Print copy estimate',
      subtitle: 'Physical prints start at $6. Print price only; standard shipping or pickup charges are confirmed separately before dispatch.',
      sortOrder: 3,
      items: [],
    },
    {
      siteKey: SITE_KEY,
      pageKey: PAGE_KEY,
      sectionKey: 'order-process',
      status: 'draft',
      visible: true,
      title: orderTitleMatch?.[1] || 'How print orders work',
      subtitle: '',
      sortOrder: 4,
      items: [
        { label: 'Choose fulfillment', text: 'Choose digital download or print copy, then select a catalog print or upload your image.', sortOrder: 0 },
        { label: 'Provide delivery details', text: 'Provide name, phone, email and shipping or digital-delivery details as applicable.', sortOrder: 1 },
        { label: 'Confirm artwork', text: 'We confirm artwork, final size, print price, and shipping or pickup charges before production.', sortOrder: 2 },
        { label: 'Complete payment', text: 'After payment by PayPal/Razorpay or WhatsApp confirmation, printing starts.', sortOrder: 3 },
        { label: 'Shipping', text: 'Standard shipping is charged extra as per address, package size, and courier rate; local pickup can be arranged where available.', sortOrder: 4 },
        { label: 'Dispatch', text: 'Dispatch details and tracking are shared after packing. Custom prints are made to order.', sortOrder: 5 },
      ],
    },
    {
      siteKey: SITE_KEY,
      pageKey: PAGE_KEY,
      sectionKey: 'zodiac-rose-mapping',
      status: 'draft',
      visible: true,
      title: zodiacTitleMatch?.[1] || 'Rose color mapping for all zodiac signs',
      subtitle: zodiacSubtitleMatch?.[1] || 'Use this as a ready-made catalog for astrology wall prints.',
      sortOrder: 5,
      items: zodiac.map((item, index) => ({ ...item, sortOrder: index })),
    },
  ]

  const unsupported = {
    heroSecondaryCards: ['Custom Windshield Banners theme card and its description are present as fixed page markup.'],
    pricingDynamicValues: ['Shipping ranges, size/frame/paper totals and ₹ local-equivalent values are calculated in frontend code and should remain outside CMS content.'],
    productImageRelationships: products.map((product) => ({ name: product.name, legacyUrl: product.image })),
    checkoutAndPayment: ['Custom upload, checkout, payment, order, shipping and fulfillment logic are intentionally not CMS-managed.'],
  }

  return { records, unsupported, productCount: products.length, zodiacCount: zodiac.length }
}

async function authenticateMigrationAdmin() {
  const cmsUrl = (process.env.CMS_API_URL || 'https://cms.aheadterra.com/api/website-content').replace(/\/api\/website-content\/?$/, '')
  const token = process.env.CMS_ADMIN_TOKEN

  if (token) {
    const me = await fetch(`${cmsUrl}/api/cms-auth/me`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      cache: 'no-store',
    }).catch(() => null)
    if (!me?.ok) throw new Error('CMS_ADMIN_TOKEN did not authenticate safely.')
    const identity = await me.json().catch(() => null)
    if (!identity?.ok || identity?.user?.role !== 'useradmin') throw new Error('CMS_ADMIN_TOKEN is not authorized as useradmin.')
    return { kind: 'bearer', credential: token }
  }

  const email = process.env.CMS_ADMIN_EMAIL
  const password = process.env.CMS_ADMIN_PASSWORD
  if (!email || !password) {
    throw new Error('Set CMS_ADMIN_TOKEN or CMS_ADMIN_EMAIL plus CMS_ADMIN_PASSWORD for --execute. No migration writes were performed.')
  }

  const login = await fetch(`${cmsUrl}/api/cms-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
  }).catch(() => null)

  if (!login?.ok) throw new Error('CMS administrator login failed. No migration writes were performed.')

  const setCookie = login.headers.get('set-cookie') || ''
  const sessionMatch = setCookie.match(/(?:^|[,;]\s*)aheadterra_cms_session=([^;]+)/)
  if (!sessionMatch?.[1]) throw new Error('CMS administrator login did not return the expected secure session cookie.')

  const cookie = `aheadterra_cms_session=${sessionMatch[1]}`
  const me = await fetch(`${cmsUrl}/api/cms-auth/me`, {
    headers: { Cookie: cookie, Accept: 'application/json' },
    cache: 'no-store',
  }).catch(() => null)

  if (!me?.ok) throw new Error('CMS administrator session did not authenticate safely.')
  const identity = await me.json().catch(() => null)
  if (!identity?.ok || identity?.user?.role !== 'useradmin') throw new Error('CMS administrator session is not authorized as useradmin.')

  return { kind: 'cookie', credential: cookie }
}

function authHeaders(authentication) {
  if (authentication.kind === 'bearer') return { Authorization: `Bearer ${authentication.credential}` }
  return { Cookie: authentication.credential }
}

async function fetchExistingRecords(authentication) {
  const cmsApi = process.env.CMS_API_URL || 'https://cms.aheadterra.com/api/website-content'
  const headers = { Accept: 'application/json', ...(authentication ? authHeaders(authentication) : {}) }
  const response = await fetch(`${cmsApi}?limit=100&where[siteKey][in]=${SITE_KEY}&where[pageKey][equals]=${PAGE_KEY}&depth=2`, { headers }).catch(() => null)
  if (!response?.ok) return []
  const payload = await response.json().catch(() => null)
  return Array.isArray(payload?.docs) ? payload.docs : []
}

async function main() {
  const preview = buildPrintMigrationPreview()
  const execute = process.argv.includes('--execute')
  const authentication = execute ? await authenticateMigrationAdmin() : null
  const existing = await fetchExistingRecords(authentication)
  const existingKeys = new Set(existing.map((record) => `${record.siteKey}/${record.pageKey}/${record.sectionKey}`))
  const actions = preview.records.map((record) => {
    const key = `${record.siteKey}/${record.pageKey}/${record.sectionKey}`
    return { key, action: existingKeys.has(key) ? 'skip-existing' : 'create-draft', record }
  })

  if (!execute) {
    console.log(JSON.stringify({ mode: 'dry-run', execute: false, existingCount: existing.length, actions, unsupported: preview.unsupported }, null, 2))
    return
  }

  const cmsApi = process.env.CMS_API_URL || 'https://cms.aheadterra.com/api/website-content'
  const results = []
  for (const action of actions) {
    if (action.action === 'skip-existing') {
      results.push({ key: action.key, status: 'skipped', message: 'Existing record found, skipping.' })
      continue
    }

    const response = await fetch(cmsApi, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...authHeaders(authentication) },
      body: JSON.stringify(action.record),
    }).catch(() => null)

    if (!response?.ok) {
      const text = await response?.text().catch(() => '')
      results.push({ key: action.key, status: 'error', message: text })
      continue
    }

    const payload = await response.json().catch(() => null)
    if (payload?.ok) {
      results.push({ key: action.key, status: 'migrated', id: payload.id })
    } else {
      results.push({ key: action.key, status: 'error', message: JSON.stringify(payload) })
    }
  }

  console.log(JSON.stringify({ mode: 'execute', execute: true, results }, null, 2))
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
