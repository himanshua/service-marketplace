export const AHEADTERRA_ROLES = {
  ADMIN: 'useradmin',
  EXPERT: 'userexpert',
  NORMAL: 'usernormal',
}

export const CMS_AUTH_COOKIE = 'aheadterra_cms_session'

export function parseCookieHeader(cookieHeader) {
  const cookies = new Map()
  for (const part of String(cookieHeader || '').split(';')) {
    const separator = part.indexOf('=')
    if (separator < 0) continue
    const key = part.slice(0, separator).trim()
    const value = part.slice(separator + 1).trim()
    if (key) cookies.set(key, decodeURIComponent(value))
  }
  return cookies
}

export function getAheadTerraToken(headers) {
  const authorization = headers?.get?.('authorization') || headers?.authorization || ''
  const match = String(authorization).match(/^Bearer\s+(.+)$/i)
  if (match?.[1]) return match[1].trim()

  const cookieHeader = headers?.get?.('cookie') || headers?.cookie || ''
  return parseCookieHeader(cookieHeader).get(CMS_AUTH_COOKIE) || ''
}

export async function authenticateAheadTerraJwt({ token, apiUrl, fetchImpl = fetch }) {
  if (!token) return { ok: false, reason: 'missing_token' }
  if (!apiUrl) return { ok: false, reason: 'api_url_missing' }

  const normalizeApiBaseUrl = (url) => String(url || '').trim().replace(/\/$/, '').replace(/\/api$/i, '')
  const configuredApiUrl = normalizeApiBaseUrl(apiUrl)
  const productionApiUrl = 'https://service-marketplace-backend.onrender.com'
  const candidates = configuredApiUrl === productionApiUrl
    ? [configuredApiUrl]
    : [configuredApiUrl, productionApiUrl]

  for (const candidateApiUrl of candidates) {
    try {
      const response = await fetchImpl(`${candidateApiUrl}/api/auth/me`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })

      if (!response.ok) {
        if (candidateApiUrl === productionApiUrl || candidates.length === 1) {
          return { ok: false, reason: response.status === 401 || response.status === 403 ? 'invalid_or_expired' : 'auth_unavailable' }
        }
        continue
      }

      const data = await response.json().catch(() => ({}))
      const user = data?.user
      if (!user?.id || !user?.email || !Object.values(AHEADTERRA_ROLES).includes(user.role)) {
        return { ok: false, reason: 'invalid_identity' }
      }

      return {
        ok: true,
        user: {
          id: String(user.id),
          collection: 'users',
          email: String(user.email),
          role: String(user.role),
          name: String(user.name || ''),
          _strategy: 'aheadterra-servicesdb-jwt',
        },
      }
    } catch (_error) {
      if (candidateApiUrl === productionApiUrl || candidates.length === 1) {
        return { ok: false, reason: 'auth_unavailable' }
      }
    }
  }

  return { ok: false, reason: 'auth_unavailable' }
}

export function canAccessAdmin(role) {
  return role === AHEADTERRA_ROLES.ADMIN || role === AHEADTERRA_ROLES.EXPERT
}

export function canReadCms(role) {
  return role === AHEADTERRA_ROLES.ADMIN || role === AHEADTERRA_ROLES.EXPERT
}

export function canCreateDraft(role) {
  return role === AHEADTERRA_ROLES.ADMIN || role === AHEADTERRA_ROLES.EXPERT
}

export function canUpdateDraft(role) {
  return role === AHEADTERRA_ROLES.ADMIN || role === AHEADTERRA_ROLES.EXPERT
}

export function canPublish(role) {
  return role === AHEADTERRA_ROLES.ADMIN
}

export function canApprove(role) {
  return role === AHEADTERRA_ROLES.ADMIN
}

export function canDeletePublished(role) {
  return role === AHEADTERRA_ROLES.ADMIN
}

export function canDeleteDraft(role) {
  return role === AHEADTERRA_ROLES.ADMIN
}

export function canUpdateContent(role, status) {
  if (role === AHEADTERRA_ROLES.ADMIN) return true
  if (role !== AHEADTERRA_ROLES.EXPERT) return false
  return status !== 'published'
}

export function canDeleteContent(role, status) {
  if (role === AHEADTERRA_ROLES.ADMIN) return true
  if (role !== AHEADTERRA_ROLES.EXPERT) return false
  return status !== 'published'
}
