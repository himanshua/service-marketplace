import config from '@payload-config'
import { getPayload } from 'payload'
import { handleXDisconnect } from '../../../../../lib/xOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request) {
  return handleXDisconnect(request, {
    getPayload: () => getPayload({ config }),
  })
}
