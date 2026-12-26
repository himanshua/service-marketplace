import { getPayload } from 'payload'
import config from '../../../../payload.config.ts'
import { handleMediaLockIndexRequest } from '../../../../lib/mediaLockIndexHttp.js'

export const runtime = 'nodejs'
export const maxDuration = 300

export async function POST(request) {
  return handleMediaLockIndexRequest(request, {
    getPayload: () => getPayload({ config }),
  })
}
