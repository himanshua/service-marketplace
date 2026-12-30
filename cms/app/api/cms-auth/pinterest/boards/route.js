import config from '@payload-config'
import { getPayload } from 'payload'
import { handlePinterestBoards } from '../../../../../lib/pinterestOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request) {
  return handlePinterestBoards(request, {
    getPayload: () => getPayload({ config }),
  })
}
