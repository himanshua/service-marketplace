import { getAheadTerraToken, authenticateAheadTerraJwt } from './aheadterraAuth.js'
import {
  discardPrintProductDraft,
  publishPrintProductDraft,
  readPrintProductDraft,
  rollbackPrintProductVersion,
  savePrintProductDraft,
} from './printProductDrafts.js'

const clientErrors = new Map([
  ['invalid_slug', 400], ['invalid_changes', 400], ['invalid_media', 400],
  ['invalid_version', 400], ['product_not_found', 404], ['version_not_found', 404],
  ['draft_conflict', 409], ['publish_conflict', 409],
  ['product_not_unique', 409], ['incomplete_rollback', 409], ['incomplete_snapshot', 409],
])

export async function handlePrintDraftRequest(request, { getPayload, authenticate = authenticateAheadTerraJwt }) {
  if (!/^Bearer\s+\S+$/i.test(request.headers.get('authorization') || '')) {
    return Response.json({ ok: false, reason: 'missing_bearer' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
  }
  const token = getAheadTerraToken(request.headers)
  const auth = await authenticate({ token, apiUrl: process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com' })
  if (!auth.ok) return Response.json({ ok: false, reason: auth.reason }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
  if (auth.user.role !== 'useradmin') return Response.json({ ok: false, reason: 'admin_required' }, { status: 403, headers: { 'Cache-Control': 'no-store' } })

  let body
  if (request.method !== 'GET') {
    try {
      body = await request.json()
    } catch {
      return Response.json({ ok: false, reason: 'invalid_json' }, { status: 400 })
    }
  }
  const slug = request.method === 'GET' ? new URL(request.url).searchParams.get('slug') : body?.slug
  try {
    const payload = await getPayload()
    let result
    if (request.method === 'GET') result = await readPrintProductDraft(payload, auth.user.id, slug)
    else if (body?.action === 'save') result = await savePrintProductDraft(payload, auth.user.id, slug, body.snapshot, body.revision, body.expectedPublished)
    else if (body?.action === 'discard') await discardPrintProductDraft(payload, auth.user.id, slug, body.revision)
    else if (body?.action === 'publish') result = await publishPrintProductDraft(payload, auth.user.id, slug, body.revision)
    else if (body?.action === 'rollback') result = await rollbackPrintProductVersion(payload, auth.user.id, slug, body.version, body.expectedPublished)
    else return Response.json({ ok: false, reason: 'invalid_action' }, { status: 400 })
    return Response.json({ ok: true, result: result ?? null }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    const status = clientErrors.get(error?.code)
    if (!status) console.error('[Print drafts] operation failed', error)
    return Response.json({
      ok: false,
      reason: status ? error.code : 'print_draft_failed',
      message: status ? error.message : 'Unable to complete the product operation.',
    }, { status: status || 500, headers: { 'Cache-Control': 'no-store' } })
  }
}
