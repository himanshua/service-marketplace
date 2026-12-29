import config from '@payload-config'
import { getPayload } from 'payload'
import {
  handleMetaDataDeletionStatusOptions,
  handleMetaDataDeletionStatusRequest,
} from '../../../../../lib/metaDataDeletion.js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function OPTIONS(request) {
  return handleMetaDataDeletionStatusOptions(request)
}

export async function GET(request) {
  return handleMetaDataDeletionStatusRequest(request, {
    getPayload: () => getPayload({ config }),
  })
}
