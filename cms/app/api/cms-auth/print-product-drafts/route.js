import { getPayload } from 'payload'
import config from '../../../../payload.config.ts'
import { handlePrintDraftRequest } from '../../../../lib/printDraftHttp.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const handle = (request) => handlePrintDraftRequest(request, { getPayload: () => getPayload({ config }) })

export const GET = handle
export const POST = handle
