import { getPayload } from 'payload'
import config from '../../../../payload.config'
import { runDueAiBlogAutomations } from '../../../../lib/aiBlogAutomation.js'

export const runtime = 'nodejs'

export async function GET(request) {
  const secret = String(process.env.CRON_SECRET || '')
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ ok: false, reason: 'unauthorized' }, { status: 401 })
  }
  const payload = await getPayload({ config })
  const result = await runDueAiBlogAutomations(payload)
  return Response.json({ ok: true, ...result }, {
    headers: { 'Cache-Control': 'no-store' },
  })
}
