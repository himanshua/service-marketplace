import config from '@payload-config'
import { getPayload } from 'payload'
import { handleMetaDataDeletionRequest } from '../../../../lib/metaDataDeletion.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request) {
  return handleMetaDataDeletionRequest(request, {
    getPayload: () => getPayload({ config }),
  })
}
