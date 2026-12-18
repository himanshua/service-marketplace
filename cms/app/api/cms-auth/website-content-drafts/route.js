import { getPayload } from 'payload'
import config from '../../../../payload.config.ts'
import { handleWebsiteContentDraftRequest } from '../../../../lib/websiteContentDraftHttp.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const handle = (request) => handleWebsiteContentDraftRequest(request, { getPayload: () => getPayload({ config }) })

export const GET = handle
export const POST = handle
