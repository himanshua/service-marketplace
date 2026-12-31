import config from '@payload-config'
import { getPayload } from 'payload'
import { handleThreadsDisconnect } from '../../../../../lib/threadsOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request) {
  return handleThreadsDisconnect(request, {
    getPayload: () => getPayload({ config }),
  })
}
