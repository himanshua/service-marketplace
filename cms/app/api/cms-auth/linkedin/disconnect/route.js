import config from '@payload-config'
import { getPayload } from 'payload'
import { handleLinkedInDisconnect } from '../../../../../lib/linkedinOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request) {
  return handleLinkedInDisconnect(request, {
    getPayload: () => getPayload({ config }),
  })
}
