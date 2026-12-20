export const CANONICAL_PERSISTENT_ROOTS = new Set(['astro', 'travel', 'dev', 'realty', 'tax'])

export function shouldRedirectSubdomainRootToMain({
  subdomain,
  pathname,
  host,
  refererHost,
  hasInternalNavCookie,
  knownSubdomain,
  isEditorPreview = false,
}) {
  return Boolean(
    !isEditorPreview
    &&
    subdomain
    && knownSubdomain
    && !CANONICAL_PERSISTENT_ROOTS.has(subdomain)
    && pathname === '/'
    && (refererHost === host || hasInternalNavCookie)
  )
}
