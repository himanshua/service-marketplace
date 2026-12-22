import { handleAiVoicesStorageHealthRequest } from '../../../../../lib/aiVoicesHttp.js'

export const runtime = 'nodejs'

export async function POST(request) {
  return handleAiVoicesStorageHealthRequest(request)
}
