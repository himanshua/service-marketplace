import { handleThreadsConnect } from '../../../../../lib/threadsOAuth.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request) {
  return handleThreadsConnect(request)
}
