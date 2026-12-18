import { getBrowserAheadTerraJwt } from './cmsEndpoints.js'

export function watchEditorSession(browser, onChange, fetchSession = fetch) {
  let generation = 0
  let active = true

  async function check() {
    const request = ++generation
    const token = getBrowserAheadTerraJwt(browser)
    if (!token) {
      console.info('[AheadTerra CMS] session check', { tokenPresent: false, reason: 'missing_bearer' })
      onChange(null)
      return
    }

    try {
      const response = await fetchSession('/api/website-content/session', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
      const payload = await response.json()
      if (!active || request !== generation || token !== getBrowserAheadTerraJwt(browser)) return
      const session = response.ok && payload?.authenticated === true
        && ['useradmin', 'userexpert'].includes(payload?.role)
        ? { role: payload.role, user: payload.user || null }
        : null
      console.info('[AheadTerra CMS] session check', { tokenPresent: true, status: response.status, authenticated: Boolean(session), role: payload?.role || null, reason: payload?.reason || null })
      onChange(session)
    } catch (error) {
      if (!active || request !== generation || token !== getBrowserAheadTerraJwt(browser)) return
      console.error('[AheadTerra CMS] session check failed', error)
      onChange(null)
    }
  }

  const onStorage = (event) => {
    if (event.key === 'token' || event.key === null) check()
  }
  browser.addEventListener('storage', onStorage)
  browser.addEventListener('focus', check)
  browser.addEventListener('aheadterra:auth-changed', check)
  check()

  return () => {
    active = false
    generation += 1
    browser.removeEventListener('storage', onStorage)
    browser.removeEventListener('focus', check)
    browser.removeEventListener('aheadterra:auth-changed', check)
  }
}

export function watchEditorAuth(browser, onChange, fetchSession = fetch) {
  return watchEditorSession(browser, (session) => onChange(session?.role === 'useradmin'), fetchSession)
}
