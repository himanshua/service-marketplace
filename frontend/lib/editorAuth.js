import { getBrowserAheadTerraJwt } from './cmsEndpoints.js'

export function watchEditorAuth(browser, onChange, fetchSession = fetch) {
  let generation = 0
  let active = true

  async function check() {
    const request = ++generation
    const token = getBrowserAheadTerraJwt(browser)
    if (!token) {
      console.info('[AheadTerra CMS] session check', { tokenPresent: false, reason: 'missing_bearer' })
      onChange(false)
      return
    }

    try {
      const response = await fetchSession('/api/website-content/session', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
      const payload = await response.json()
      if (!active || request !== generation || token !== getBrowserAheadTerraJwt(browser)) return
      const authorized = response.ok && payload?.authenticated === true && payload?.role === 'useradmin'
      console.info('[AheadTerra CMS] session check', { tokenPresent: true, status: response.status, authenticated: authorized, role: payload?.role || null, reason: payload?.reason || null })
      onChange(authorized)
    } catch (error) {
      if (!active || request !== generation || token !== getBrowserAheadTerraJwt(browser)) return
      console.error('[AheadTerra CMS] session check failed', error)
      onChange(false)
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
