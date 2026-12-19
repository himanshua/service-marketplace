import { getPayload } from 'payload'
import config from '../../../../payload.config'
import { handleAiBlogRequest } from '../../../../lib/aiBlogHttp.js'

export const runtime = 'nodejs'

export async function POST(request) {
  return handleAiBlogRequest(request, { getPayload: () => getPayload({ config }) })
}
