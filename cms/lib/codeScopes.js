import { canonicalizeCodeDrafts } from './codeDrafts.js'

const KEY = /^[a-z0-9][a-z0-9-]{0,119}$/
const SCOPES = new Set(['global', 'site', 'page', 'component'])
export const APPROVED_CODE_COMPONENTS = new Set(['hero', 'features', 'contact-form'])

export function canonicalizeCodeConfiguration(value, identity) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw Object.assign(new Error('Code configuration must be an object.'), { code: 'invalid_code_scope' })
  }
  if (!SCOPES.has(value.scope)) throw Object.assign(new Error('Unsupported code scope.'), { code: 'invalid_code_scope' })
  if (!KEY.test(String(value.siteKey || '')) || !KEY.test(String(value.pageKey || '')) || !KEY.test(String(value.sectionKey || ''))) {
    throw Object.assign(new Error('Invalid code scope identifiers.'), { code: 'invalid_code_scope' })
  }
  if (String(value.siteKey) !== String(identity.siteKey) || String(value.pageKey) !== String(identity.pageKey) || String(value.sectionKey) !== String(identity.sectionKey)) {
    throw Object.assign(new Error('Code configuration does not match its WebsiteContent identity.'), { code: 'invalid_code_scope' })
  }
  if (value.scope === 'global' && (identity.siteKey !== 'aheadterra' || identity.pageKey !== 'global-code' || identity.sectionKey !== 'global')) {
    throw Object.assign(new Error('Global code must use the approved global identity.'), { code: 'invalid_code_scope' })
  }
  if (value.scope === 'site' && (identity.pageKey !== 'site-code' || identity.sectionKey !== 'main')) {
    throw Object.assign(new Error('Site code must use the approved site identity.'), { code: 'invalid_code_scope' })
  }
  if (value.scope === 'page' && identity.sectionKey !== 'code-page') {
    throw Object.assign(new Error('Page code must use the approved page scope section.'), { code: 'invalid_code_scope' })
  }
  if (value.scope === 'component') {
    if (!APPROVED_CODE_COMPONENTS.has(value.componentKey) || identity.sectionKey !== `code-component-${value.componentKey}`) {
      throw Object.assign(new Error('Component code must reference an approved component identity.'), { code: 'invalid_code_scope' })
    }
  }
  return {
    scope: value.scope,
    siteKey: identity.siteKey,
    pageKey: identity.pageKey,
    sectionKey: identity.sectionKey,
    ...(value.componentKey ? { componentKey: value.componentKey } : {}),
    enabled: false,
    override: value.override === true,
    drafts: canonicalizeCodeDrafts(value.drafts, `code-${value.scope}-${value.componentKey || identity.sectionKey}`),
  }
}
