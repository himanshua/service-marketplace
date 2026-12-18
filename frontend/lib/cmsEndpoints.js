export const PRODUCTION_CMS_ORIGIN = 'https://cms.aheadterra.com'
export const PRODUCTION_CMS_SERVICE_ORIGIN = 'https://service-marketplace-vz1w.vercel.app'
export const LOCAL_CMS_ORIGIN = 'http://localhost:3100'
const SHARED_AHEADTERRA_JWT_COOKIE = 'aheadterra_editor_jwt'

function readSharedAheadTerraJwt(browser) {
  try {
    const prefix = `${SHARED_AHEADTERRA_JWT_COOKIE}=`
    const match = String(browser.document?.cookie || '')
      .split(';')
      .map((entry) => entry.trim())
      .find((entry) => entry.startsWith(prefix))
    return match ? decodeURIComponent(match.slice(prefix.length)).trim() : ''
  } catch (_error) {
    return ''
  }
}

function sharedCookieAttributes(browser) {
  const hostname = String(browser.location?.hostname || '').toLowerCase()
  if (browser.location?.protocol !== 'https:' || !(hostname === 'aheadterra.com' || hostname.endsWith('.aheadterra.com'))) return ''
  return '; Domain=.aheadterra.com; Path=/; Secure; SameSite=Lax'
}

export function persistBrowserAheadTerraJwt(browser = typeof window === 'undefined' ? null : window, token = '') {
  if (!browser) return ''
  const jwt = String(token || '').trim()
  if (!jwt) return ''
  const attributes = sharedCookieAttributes(browser)
  if (attributes) browser.document.cookie = `${SHARED_AHEADTERRA_JWT_COOKIE}=${encodeURIComponent(jwt)}${attributes}; Max-Age=604800`
  return jwt
}

export function storeBrowserAheadTerraJwt(browser = typeof window === 'undefined' ? null : window, token = '') {
  if (!browser) return ''
  const jwt = String(token || '').trim()
  if (!jwt) return ''
  browser.localStorage.setItem('token', jwt)
  persistBrowserAheadTerraJwt(browser, jwt)
  browser.dispatchEvent(new Event('aheadterra:auth-changed'))
  return jwt
}

export function clearBrowserAheadTerraJwt(browser = typeof window === 'undefined' ? null : window) {
  if (!browser) return
  const attributes = sharedCookieAttributes(browser)
  if (attributes) browser.document.cookie = `${SHARED_AHEADTERRA_JWT_COOKIE}=;${attributes}; Max-Age=0`
}

export function clearBrowserAheadTerraAuth(browser = typeof window === 'undefined' ? null : window) {
  if (!browser) return
  browser.localStorage.removeItem('token')
  browser.localStorage.removeItem('role')
  browser.localStorage.removeItem('user')
  clearBrowserAheadTerraJwt(browser)
  browser.dispatchEvent(new Event('aheadterra:auth-changed'))
}

export function isDefinitiveAuthFailure(status) {
  return [401, 403, 404].includes(Number(status))
}

export function getBrowserAheadTerraJwt(browser = typeof window === 'undefined' ? null : window) {
  if (!browser) return ''
  try {
    const localJwt = String(browser.localStorage.getItem('token') || '').trim()
    if (localJwt) {
      persistBrowserAheadTerraJwt(browser, localJwt)
      return localJwt
    }
    return readSharedAheadTerraJwt(browser)
  } catch (_error) {
    return readSharedAheadTerraJwt(browser)
  }
}

export function getBrowserBearerAuthorization() {
  const jwt = getBrowserAheadTerraJwt()
  return jwt ? `Bearer ${jwt}` : ''
}

export function getCmsOrigin(nodeEnv = (typeof process !== 'undefined' ? process.env.NODE_ENV : undefined)) {
  return nodeEnv === 'production' ? PRODUCTION_CMS_ORIGIN : LOCAL_CMS_ORIGIN
}

export function getCmsEndpoints(nodeEnv = (typeof process !== 'undefined' ? process.env.NODE_ENV : undefined)) {
  return endpointsForOrigin(getCmsOrigin(nodeEnv))
}

export function getCmsServerEndpoints(nodeEnv = (typeof process !== 'undefined' ? process.env.NODE_ENV : undefined)) {
  const origin = nodeEnv === 'production' ? PRODUCTION_CMS_SERVICE_ORIGIN : LOCAL_CMS_ORIGIN
  return endpointsForOrigin(origin)
}

function endpointsForOrigin(origin) {
  return {
    origin,
    publicMedia: `${origin}/api/public-media`,
    websiteContent: `${origin}/api/website-content`,
    cmsAuthMe: `${origin}/api/cms-auth/me`,
    publicMediaUploadAuthorize: `${origin}/api/cms-auth/public-media-upload/authorize`,
    publicMediaUploadConfirm: `${origin}/api/cms-auth/public-media-upload/confirm`,
  }
}
