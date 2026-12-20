import { getCmsServerEndpoints } from './cmsEndpoints'

const endpoints = getCmsServerEndpoints()

export async function authorizeBlogAdmin(request) {
  const authorization = request.headers.get('authorization') || ''
  if (!/^Bearer\s+\S+$/i.test(authorization)) return null
  const response = await fetch(endpoints.cmsAuthMe, {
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
