import config from '@payload-config'
import { getPayload } from 'payload'
import { handleFacebookStatus } from '../../../../../lib/facebookOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request) {
  return handleFacebookStatus(request, {
    getPayload: () => getPayload({ config }),
  })
}
