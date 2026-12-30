import config from '@payload-config'
import { getPayload } from 'payload'
import { handlePinterestDisconnect } from '../../../../../lib/pinterestOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request) {
  return handlePinterestDisconnect(request, {
    getPayload: () => getPayload({ config }),
  })
}
