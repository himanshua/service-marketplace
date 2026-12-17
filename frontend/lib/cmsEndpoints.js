export const PRODUCTION_CMS_ORIGIN = 'https://cms.aheadterra.com'
export const PRODUCTION_CMS_SERVICE_ORIGIN = 'https://service-marketplace-vz1w.vercel.app'
export const LOCAL_CMS_ORIGIN = 'http://localhost:3100'

export function getBrowserAheadTerraJwt(browser = typeof window === 'undefined' ? null : window) {
  if (!browser) return ''
  try {
    return String(browser.localStorage.getItem('token') || '').trim()
  } catch (_error) {
    return ''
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
