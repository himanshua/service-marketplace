import config from '@payload-config'
import { getPayload } from 'payload'
import { handleFacebookDisconnect } from '../../../../../lib/facebookOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request) {
  return handleFacebookDisconnect(request, {
    getPayload: () => getPayload({ config }),
  })
}
