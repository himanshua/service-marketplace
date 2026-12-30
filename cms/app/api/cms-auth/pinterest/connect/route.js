import { handlePinterestConnect } from '../../../../../lib/pinterestOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request) {
  return handlePinterestConnect(request)
}
