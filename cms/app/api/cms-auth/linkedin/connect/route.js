import { handleLinkedInConnect } from '../../../../../lib/linkedinOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request) {
  return handleLinkedInConnect(request)
}
