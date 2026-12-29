import { handleFacebookConnect } from '../../../../../lib/facebookOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request) {
  return handleFacebookConnect(request)
}
