import config from '@payload-config'
import { getPayload } from 'payload'
import { handleThreadsPosts } from '../../../../../lib/threadsOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request) {
  return handleThreadsPosts(request, {
    getPayload: () => getPayload({ config }),
  })
}
