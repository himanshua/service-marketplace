import { getCmsServerEndpoints } from './cmsEndpoints.js'

const endpoints = getCmsServerEndpoints()

const SHARED_AHEADTERRA_JWT_COOKIE = 'aheadterra_editor_jwt'

function readCookieToken(request, cookieName) {
  const cookieHeader = request?.headers?.get?.('cookie') || ''
  if (!cookieHeader) return ''
  const prefix = `${cookieName}=`
  for (const entry of String(cookieHeader).split(';')) {
    const trimmed = entry.trim()
    if (!trimmed.startsWith(prefix)) continue
    try {
      const value = decodeURIComponent(trimmed.slice(prefix.length)).trim()
      return value && !/\s/.test(value) ? value : ''
    } catch {
      return ''
    }
  }
  return ''
}

function resolveBlogAdminAuthorization(request) {
  const headerAuth = String(request?.headers?.get?.('authorization') || '').trim()
  if (/^Bearer\s+\S+$/i.test(headerAuth)) return headerAuth
  const cookieJwt = readCookieToken(request, SHARED_AHEADTERRA_JWT_COOKIE)
  return cookieJwt ? `Bearer ${cookieJwt}` : ''
}

export async function authorizeBlogAdmin(request, { fetchImpl = fetch } = {}) {
  const authorization = resolveBlogAdminAuthorization(request)
  if (!/^Bearer\s+\S+$/i.test(authorization)) return null
  const response = await fetchImpl(endpoints.cmsAuthMe, {
    headers: { Authorization: authorization },
    cache: 'no-store',
  }).catch(() => null)
  const payload = await response?.json?.().catch(() => null)
  if (!response?.ok || !payload?.ok || payload.user?.role !== 'useradmin') return null
  return authorization
}

export async function cmsAdminRequest(authorization, collection, path = '', init = {}) {
  const api = new URL(`/api/${collection}${path}`, endpoints.origin).toString()
  const response = await fetch(api, {
    ...init,
    headers: {
      Authorization: authorization,
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
    cache: 'no-store',
  }).catch(() => null)
  if (!response) return { response: null, payload: null }
  return { response, payload: await response.json().catch(() => null) }
}
