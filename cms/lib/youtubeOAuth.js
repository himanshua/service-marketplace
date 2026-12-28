import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { google } from 'googleapis'
import { authenticateAheadTerraJwt, getAheadTerraToken } from './aheadterraAuth.js'

export const YOUTUBE_OAUTH_COOKIE = 'aheadterra_youtube_oauth_state'
export const YOUTUBE_SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.readonly',
  'https://www.googleapis.com/auth/youtube.force-ssl',
]

export function youtubeOAuthConfig(env = process.env) {
  const clientId = String(env.YOUTUBE_GOOGLE_CLIENT_ID || env.GOOGLE_CLIENT_ID || '').trim()
  const clientSecret = String(env.YOUTUBE_GOOGLE_CLIENT_SECRET || env.GOOGLE_CLIENT_SECRET || '').trim()
  const redirectUri = String(env.YOUTUBE_OAUTH_REDIRECT_URI || '').trim()
  if (!clientId || !clientSecret || !redirectUri) {
    throw Object.assign(new Error('YouTube OAuth is not configured.'), { code: 'youtube_oauth_not_configured' })
  }
  return { clientId, clientSecret, redirectUri }
}

export function youtubeOAuthClient(env = process.env) {
  const config = youtubeOAuthConfig(env)
  return new google.auth.OAuth2(config.clientId, config.clientSecret, config.redirectUri)
}

function encryptionKey(env = process.env) {
  const encoded = String(env.YOUTUBE_TOKEN_ENCRYPTION_KEY || '').trim()
  if (!encoded) throw Object.assign(new Error('YouTube token encryption is not configured.'), { code: 'youtube_encryption_not_configured' })
  const key = /^[a-f0-9]{64}$/i.test(encoded)
    ? Buffer.from(encoded, 'hex')
    : Buffer.from(encoded, 'base64')
  if (key.length !== 32) throw Object.assign(new Error('YouTube token encryption key must contain 32 bytes.'), { code: 'youtube_encryption_invalid' })
  return key
}

export function encryptYouTubeToken(value, env = process.env) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(env), iv)
  const ciphertext = Buffer.concat([cipher.update(String(value || ''), 'utf8'), cipher.final()])
  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
  }
}

export function decryptYouTubeToken(connection, env = process.env) {
  const iv = Buffer.from(String(connection?.refreshTokenIv || ''), 'base64')
  const tag = Buffer.from(String(connection?.refreshTokenTag || ''), 'base64')
  const ciphertext = Buffer.from(String(connection?.refreshTokenCiphertext || ''), 'base64')
  if (!iv.length || !tag.length || !ciphertext.length) {
    throw Object.assign(new Error('Stored YouTube connection is incomplete.'), { code: 'youtube_connection_invalid' })
  }
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(env), iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8')
}

export async function youtubeAdminUser(request, env = process.env) {
  const token = getAheadTerraToken(request.headers)
  const auth = await authenticateAheadTerraJwt({
    token,
    apiUrl: env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com',
  })
  return auth.ok && auth.user?.role === 'useradmin' ? auth.user : null
}

function normalizedHandle(value) {
  return String(value || '').trim().replace(/^@/, '').toLowerCase()
}

export async function verifyYouTubeChannel(tokens, env = process.env) {
  const oauth = youtubeOAuthClient(env)
  oauth.setCredentials(tokens)
  const youtube = google.youtube({ version: 'v3', auth: oauth })
  const result = await youtube.channels.list({
    mine: true,
    part: ['id', 'snippet', 'contentDetails'],
  })
  const channels = result.data.items || []
  if (channels.length !== 1) {
    throw Object.assign(new Error('The authenticated Google account must own exactly one YouTube channel for this connection.'), {
      code: 'youtube_channel_ambiguous',
    })
  }
  const channel = channels[0]
  const expectedId = String(env.YOUTUBE_EXPECTED_CHANNEL_ID || '').trim()
  const expectedHandle = normalizedHandle(env.YOUTUBE_EXPECTED_CHANNEL_HANDLE || '@himanshutiwari8855')
  const actualHandle = normalizedHandle(channel.snippet?.customUrl)
  if ((expectedId && String(channel.id) !== expectedId) || (expectedHandle && actualHandle && actualHandle !== expectedHandle)) {
    throw Object.assign(new Error('The authenticated YouTube channel does not match the configured AheadTerra channel.'), {
      code: 'youtube_channel_mismatch',
    })
  }
  if (!actualHandle || actualHandle !== expectedHandle) {
    throw Object.assign(new Error('Could not verify the expected YouTube channel handle.'), {
      code: 'youtube_channel_unverified',
    })
  }
  return {
    channelId: String(channel.id),
    channelTitle: String(channel.snippet?.title || ''),
    channelHandle: actualHandle ? `@${actualHandle}` : '',
    channelThumbnailUrl: String(channel.snippet?.thumbnails?.high?.url || channel.snippet?.thumbnails?.default?.url || ''),
  }
}

export function signOAuthState(state, env = process.env) {
  const secret = String(env.PAYLOAD_SECRET || env.YOUTUBE_OAUTH_STATE_SECRET || '')
  if (!secret) throw Object.assign(new Error('OAuth state signing is not configured.'), { code: 'youtube_oauth_state_not_configured' })
  const signature = createHash('sha256').update(`${state}.${secret}`).digest('base64url')
  return `${state}.${signature}`
}

export function verifyOAuthState(value, env = process.env) {
  const raw = String(value || '')
  const separator = raw.lastIndexOf('.')
  if (separator <= 0) return false
  const state = raw.slice(0, separator)
  return signOAuthState(state, env) === raw
}

export async function findYouTubeConnection(payload, ownerId) {
  const result = await payload.find({
    collection: 'youtube-connections',
    depth: 0,
    limit: 1,
    where: { ownerId: { equals: String(ownerId) } },
    overrideAccess: true,
  })
  return result.docs?.[0] || null
}

export function publicYouTubeStatus(connection, env = process.env) {
  const expectedHandle = normalizedHandle(env.YOUTUBE_EXPECTED_CHANNEL_HANDLE || '@himanshutiwari8855')
  const oauthConfigured = Boolean(
    String(env.YOUTUBE_GOOGLE_CLIENT_ID || env.GOOGLE_CLIENT_ID || '').trim()
    && String(env.YOUTUBE_GOOGLE_CLIENT_SECRET || env.GOOGLE_CLIENT_SECRET || '').trim(),
  )
  const legacyRefreshTokenConfigured = Boolean(String(env.GOOGLE_REFRESH_TOKEN || env.YOUTUBE_REFRESH_TOKEN || '').trim())
  if (!connection) {
    return {
      hasConnection: false,
      connected: false,
      verified: false,
      uploadReady: oauthConfigured && legacyRefreshTokenConfigured,
      expectedHandle: `@${expectedHandle}`,
    }
  }
  const channelHandle = normalizedHandle(connection.channelHandle)
  const verified = connection.status === 'connected'
    && Boolean(connection.channelId && connection.verifiedAt)
    && Boolean(expectedHandle && channelHandle === expectedHandle)
  return {
    hasConnection: true,
    connected: connection.status === 'connected',
    verified,
    uploadReady: verified && oauthConfigured,
    channelId: connection.channelId || '',
    channelTitle: connection.channelTitle || '',
    channelHandle: connection.channelHandle || '',
    channelThumbnailUrl: connection.channelThumbnailUrl || '',
    connectedAt: connection.connectedAt || '',
    verifiedAt: connection.verifiedAt || '',
    lastError: connection.lastError || '',
    expectedHandle: `@${expectedHandle}`,
  }
}
