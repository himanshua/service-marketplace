import config from '@payload-config'
import { getPayload } from 'payload'
import { handlePinterestStatus } from '../../../../../lib/pinterestOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request) {
  return handlePinterestStatus(request, {
    getPayload: () => getPayload({ config }),
  })
}
