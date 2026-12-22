import { handleAdminVoicesPost } from '../../../../../lib/blogVoicesProxy.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request) {
  return handleAdminVoicesPost(request)
}
