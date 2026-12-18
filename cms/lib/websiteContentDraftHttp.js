import { getAheadTerraToken, authenticateAheadTerraJwt } from './aheadterraAuth.js'
import {
  discardWebsiteContentDraft,
  publishWebsiteContentDraft,
  readWebsiteContentDraftPage,
  rollbackWebsiteContentVersion,
  saveWebsiteContentDraft,
  validateWebsiteContentSourceOverlay,
} from './websiteContentDrafts.js'

const clientErrors = new Map([
  ['forbidden', 403], ['invalid_identity', 400], ['invalid_changes', 400], ['invalid_source', 400],
  ['invalid_media', 400], ['invalid_version', 400], ['scheduled_publish_unsupported', 409],
  ['print_catalog_baseline_missing', 409], ['print_catalog_products_locked', 409],
  ['draft_not_found', 404], ['version_not_found', 404],
  ['draft_conflict', 409], ['publish_conflict', 409], ['identity_conflict', 409],
  ['legacy_draft_conflict', 409], ['print_workflow_required', 409],
])

export async function handleWebsiteContentDraftRequest(
  request,
  { getPayload, authenticate = authenticateAheadTerraJwt },
) {
  if (!/^Bearer\s+\S+$/i.test(request.headers.get('authorization') || '')) {
    return Response.json({ ok: false, reason: 'missing_bearer' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
  }
  const token = getAheadTerraToken(request.headers)
  const auth = await authenticate({
    token,
    apiUrl: process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com',
  })
  if (!auth.ok) {
    return Response.json({ ok: false, reason: auth.reason }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
  }
  if (!['useradmin', 'userexpert'].includes(auth.user?.role)) {
    return Response.json({ ok: false, reason: 'role_not_allowed' }, { status: 403, headers: { 'Cache-Control': 'no-store' } })
  }

  let body
  if (request.method !== 'GET') {
    try {
      body = await request.json()
    } catch {
      return Response.json({ ok: false, reason: 'invalid_json' }, { status: 400 })
    }
  }

  try {
    const payload = await getPayload()
    let result
    if (request.method === 'GET') {
      const url = new URL(request.url)
      result = await readWebsiteContentDraftPage(
        payload,
        auth.user,
        url.searchParams.get('siteKey'),
        url.searchParams.get('pageKey'),
      )
    } else {
      const identity = body?.identity
      if (body?.action === 'save') {
        result = await saveWebsiteContentDraft(
          payload, auth.user, identity, body.snapshot, body.revision, body.expectedPublished,
        )
      } else if (body?.action === 'discard') {
        await discardWebsiteContentDraft(payload, auth.user, identity, body.revision, body.draftId || null)
      } else if (body?.action === 'publish') {
        result = await publishWebsiteContentDraft(
          payload, auth.user, identity, body.revision, body.draftId || null,
        )
      } else if (body?.action === 'rollback') {
        result = await rollbackWebsiteContentVersion(
          payload, auth.user, identity, body.version, body.expectedPublished,
        )
      } else if (body?.action === 'validate-source') {
        result = await validateWebsiteContentSourceOverlay(
          payload, auth.user, identity, body.sourceOverlay, body.visualContract,
        )
      } else {
        return Response.json({ ok: false, reason: 'invalid_action' }, { status: 400 })
      }
    }
    return Response.json({ ok: true, result: result ?? null }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    const status = clientErrors.get(error?.code)
    if (!status) console.error('[WebsiteContent drafts] operation failed', error)
    return Response.json({
      ok: false,
      reason: status ? error.code : 'website_content_draft_failed',
      message: status ? error.message : 'Unable to complete the WebsiteContent operation.',
    }, { status: status || 500, headers: { 'Cache-Control': 'no-store' } })
  }
}
