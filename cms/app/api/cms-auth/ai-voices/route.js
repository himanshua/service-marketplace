import { getPayload } from 'payload'
import config from '../../../../payload.config'
import { handleAiVoicesRequest } from '../../../../lib/aiVoicesHttp.js'

export const runtime = 'nodejs'

export async function POST(request) {
  return handleAiVoicesRequest(request, { getPayload: () => getPayload({ config }) })
}
