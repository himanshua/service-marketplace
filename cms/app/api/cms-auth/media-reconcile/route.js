import { NextResponse } from 'next/server.js'
import { S3Client } from '@aws-sdk/client-s3'
import { getPayload } from 'payload'
import config from '../../../../payload.config.ts'
import { authenticateAheadTerraJwt, getAheadTerraToken } from '../../../../lib/aheadterraAuth.js'
import { reconcileOrphanMedia } from '../../../../lib/mediaCleanup.js'

export const runtime = 'nodejs'

export async function POST(request) {
  const apiUrl = process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com'
  const token = getAheadTerraToken(request.headers)
  const result = await authenticateAheadTerraJwt({ token, apiUrl })

  if (!result.ok) return NextResponse.json({ ok: false, reason: result.reason }, { status: 401 })
  if (result.user.role !== 'useradmin') return NextResponse.json({ ok: false, reason: 'admin_required' }, { status: 403 })

  const bucket = process.env.R2_BUCKET
  if (!bucket || !process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY || !process.env.R2_ENDPOINT) {
    return NextResponse.json({ ok: false, reason: 'r2_not_configured' }, { status: 503 })
  }

  const body = await request.json().catch(() => ({}))
  const dryRun = body?.dryRun !== false

  try {
    const payload = await getPayload({ config })
    const r2Client = new S3Client({
      region: process.env.R2_REGION || 'auto',
      endpoint: process.env.R2_ENDPOINT,
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      },
    })

    const report = await reconcileOrphanMedia({ payload, r2Client, bucket, dryRun })
    if (report.lockDenied) {
      return NextResponse.json({ ok: false, reason: 'reconciliation_in_progress' }, { status: 409 })
    }
    payload.logger.info({
      msg: 'Media reconciliation completed',
      dryRun: report.dryRun,
      validKeys: report.validKeys,
      orphanCandidateCount: report.orphanCandidates.length,
      deleted: report.deleted,
    })
    return NextResponse.json({ ok: true, report })
  } catch (error) {
    return NextResponse.json({ ok: false, reason: 'reconciliation_failed' }, { status: 500 })
  }
}
