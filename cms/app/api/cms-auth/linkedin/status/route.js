import config from '@payload-config'
import { getPayload } from 'payload'
import { handleLinkedInStatus } from '../../../../../lib/linkedinOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request) {
  return handleLinkedInStatus(request, {
    getPayload: () => getPayload({ config }),
  })
}
