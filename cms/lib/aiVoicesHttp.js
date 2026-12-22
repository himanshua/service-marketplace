import { publicAiVoiceCatalog } from './aiVoiceCatalog.js'
import { estimateVoiceAuditionCost } from './aiVoiceCost.js'
import { voiceAuditionStorageContract } from './aiVoiceAudition.js'
import { authenticateAheadTerraJwt, getAheadTerraToken } from './aheadterraAuth.js'

async function adminUser(request, env) {
  const auth = await authenticateAheadTerraJwt({
    token: getAheadTerraToken(request.headers),
    apiUrl: env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com',
  })
  return auth.ok && auth.user?.role === 'useradmin' ? auth.user : null
}

export async function handleAiVoicesRequest(request, { env = process.env } = {}) {
  const user = await adminUser(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  const body = await request.json().catch(() => null)
  if (!body || body.action !== 'capabilities') {
    return Response.json({ ok: false, reason: 'invalid_action' }, { status: 400 })
  }
  const catalog = publicAiVoiceCatalog(env)
  const geminiTtsConfigured = catalog.providers.find((provider) => provider.id === 'gemini')?.configured === true
  const sarvamTtsConfigured = catalog.providers.find((provider) => provider.id === 'sarvam')?.configured === true
  return Response.json({
    ok: true,
    capabilities: {
      geminiTtsConfigured,
      sarvamTtsConfigured,
      providerCallsEnabled: false,
      audioGenerationEnabled: false,
      edgeFallbackEnabled: false,
    },
    catalog,
    estimateExamples: {
      gemini: estimateVoiceAuditionCost({
        provider: 'gemini',
        characterCount: 500,
        audioSeconds: 30,
        accountTier: 'unknown',
      }),
      sarvam: estimateVoiceAuditionCost({
        provider: 'sarvam',
        characterCount: 500,
      }),
    },
    storageContract: voiceAuditionStorageContract(),
  }, { headers: { 'Cache-Control': 'no-store' } })
}
