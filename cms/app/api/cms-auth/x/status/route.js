import config from '@payload-config'
import { getPayload } from 'payload'
import { handleXStatus } from '../../../../../lib/xOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request) {
  return handleXStatus(request, {
    getPayload: () => getPayload({ config }),
  })
}
