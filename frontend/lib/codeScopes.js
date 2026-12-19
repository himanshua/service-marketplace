export const CODE_SCOPES = ['global', 'site', 'page', 'component']
export const APPROVED_CODE_COMPONENTS = ['hero', 'features', 'contact-form']

export function codeScopeIdentity(identity, scope, componentKey = 'hero') {
  if (!identity?.siteKey || !identity?.pageKey) return null
  if (scope === 'global') return { siteKey: 'aheadterra', pageKey: 'global-code', sectionKey: 'global' }
  if (scope === 'site') return { siteKey: identity.siteKey, pageKey: 'site-code', sectionKey: 'main' }
  if (scope === 'page') return { siteKey: identity.siteKey, pageKey: identity.pageKey, sectionKey: 'code-page' }
  if (!APPROVED_CODE_COMPONENTS.includes(componentKey)) return null
  return { siteKey: identity.siteKey, pageKey: identity.pageKey, sectionKey: `code-component-${componentKey}` }
}

export function codeScopeConfiguration(identity, scope, componentKey, drafts) {
  const target = codeScopeIdentity(identity, scope, componentKey)
  if (!target) return null
  return {
    scope,
    ...target,
    ...(scope === 'component' ? { componentKey } : {}),
    enabled: false,
    override: true,
    drafts: { version: 1, css: '', javascript: '', react: '', html: '', ...drafts },
  }
}

export function effectiveCodeConfiguration(entries) {
  const order = ['global', 'site', 'page', 'component']
  const active = order.map((scope) => entries[scope]).filter((entry) => entry?.override === true)
  const inheritedFrom = active.map((entry) => entry.scope)
  return {
    css: active.map((entry) => entry.drafts?.css || '').filter(Boolean).join('\n\n'),
    html: [...active].reverse().find((entry) => entry.drafts?.html)?.drafts.html || '',
    javascript: [...active].reverse().find((entry) => entry.drafts?.javascript)?.drafts.javascript || '',
    react: [...active].reverse().find((entry) => entry.drafts?.react)?.drafts.react || '',
    inheritedFrom,
  }
}
