import { getPayload } from 'payload'
import config from '../../../../../../payload.config'
import { handleAiVoicesAudioRequest } from '../../../../../../lib/aiVoicesHttp.js'

export const runtime = 'nodejs'

export async function GET(request, context) {
  return handleAiVoicesAudioRequest(request, context, { getPayload: () => getPayload({ config }) })
}
