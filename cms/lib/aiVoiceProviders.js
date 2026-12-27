const DEFAULT_TIMEOUT_MS = 30_000
export const SARVAM_MAX_REST_CHARACTERS = 2500
export const GEMINI_MAX_SINGLE_REQUEST_CHARS = 5000

export function maxSingleRequestTtsChars(provider) {
  return String(provider || '').trim().toLowerCase() === 'sarvam'
    ? SARVAM_MAX_REST_CHARACTERS
    : GEMINI_MAX_SINGLE_REQUEST_CHARS
}

export function isVoiceProviderCallsEnabled(env = process.env) {
  return String(env.AI_VOICE_PROVIDER_CALLS_ENABLED || '').trim().toLowerCase() === 'true'
}

export function isVoiceAuditionsEnabled(env = process.env) {
  if (String(env.AI_VOICE_PROVIDER_CALLS_ENABLED ?? '').trim().toLowerCase() === 'false') {
    return false
  }
  return String(env.AI_VOICE_AUDITIONS_ENABLED || '').trim().toLowerCase() === 'true'
}

export function isVideoSceneTtsEnabled(env = process.env) {
  if (String(env.AI_VOICE_PROVIDER_CALLS_ENABLED ?? '').trim().toLowerCase() === 'false') {
    return false
  }
  return String(env.AI_VIDEO_SCENE_TTS_ENABLED || '').trim().toLowerCase() === 'true'
}

export function pcm16ToWav(pcmBuffer, sampleRate = 24000, channels = 1) {
  const byteRate = sampleRate * channels * 2
  const blockAlign = channels * 2
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + pcmBuffer.length, 4)
  header.write('WAVE', 8)
  header.write('fmt ', 12)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(channels, 22)
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(byteRate, 28)
  header.writeUInt16LE(blockAlign, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(pcmBuffer.length, 40)
  return Buffer.concat([header, pcmBuffer])
}

function parseSampleRate(mimeType) {
  const match = /rate=(\d+)/i.exec(String(mimeType || ''))
  return match ? Number(match[1]) : 24000
}

function normalizeGeminiAudio(base64Data, mimeType) {
  const raw = Buffer.from(String(base64Data || ''), 'base64')
  if (!raw.length) {
    throw Object.assign(new Error('Gemini TTS returned empty audio.'), { code: 'gemini_tts_empty_audio', status: 502 })
  }
  const normalizedMime = String(mimeType || 'audio/L16;rate=24000').toLowerCase()
  const baseMime = normalizedMime.split(';')[0].trim()
  if (!baseMime.startsWith('audio/')) {
    throw Object.assign(new Error('Gemini TTS returned a non-audio MIME type.'), {
      code: 'gemini_tts_invalid_response',
      status: 502,
    })
  }
  if (normalizedMime.includes('audio/l16') || normalizedMime.includes('audio/pcm')) {
    return {
      audioBuffer: pcm16ToWav(raw, parseSampleRate(normalizedMime)),
      mimeType: 'audio/wav',
    }
  }
  if ((baseMime === 'audio/wav' || baseMime === 'audio/x-wav')
    && !(raw.length >= 12 && raw.subarray(0, 4).toString('ascii') === 'RIFF')) {
    throw Object.assign(new Error('Gemini TTS returned invalid WAV audio bytes.'), {
      code: 'gemini_tts_invalid_audio',
      status: 502,
    })
  }
  return {
    audioBuffer: raw,
    mimeType: baseMime || 'audio/mpeg',
  }
}

function extractAudioNode(node, depth = 0) {
  if (!node || typeof node !== 'object' || depth > 5) return null
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = extractAudioNode(item, depth + 1)
      if (found) return found
    }
    return null
  }
  const inline = node.inline_data || node.inlineData
  if (inline && typeof inline === 'object' && typeof inline.data === 'string' && inline.data.trim()) {
    const inlineMime = String(inline.mime_type || inline.mimeType || '').trim()
    if (inlineMime.toLowerCase().startsWith('audio/')) {
      return { data: inline.data, mimeType: inlineMime }
    }
  }
  if (typeof node.data === 'string' && node.data.trim()) {
    const nodeMime = String(node.mime_type || node.mimeType || '').trim()
    const isAudioMime = nodeMime.toLowerCase().startsWith('audio/')
    const isAudioType = String(node.type || '').toLowerCase() === 'audio' && (!nodeMime || isAudioMime)
    if (isAudioMime || isAudioType) {
      return { data: node.data, mimeType: nodeMime || 'audio/wav' }
    }
  }
  for (const key of ['content', 'parts', 'outputs', 'output']) {
    if (node[key]) {
      const found = extractAudioNode(node[key], depth + 1)
      if (found) return found
    }
  }
  return null
}

function extractInteractionsAudio(payload) {
  if (!payload || typeof payload !== 'object') return null
  for (const key of ['steps', 'outputs', 'output', 'content']) {
    if (payload[key]) {
      const found = extractAudioNode(payload[key], 0)
      if (found) return found
    }
  }
  return null
}

async function callGeminiTts({
  model,
  voiceId,
  languageCode,
  script,
  style,
  env,
  fetchImpl,
  timeoutMs,
}) {
  const normalizedModel = String(model || '').trim()
  const accountTier = normalizedModel === 'gemini-3.8-flash-lite-tts' ? 'free' : 'paid'
  const apiKey = accountTier === 'free'
    ? String(env.GEMINI_FREE_TTS_API_KEY || '').trim()
    : String(env.GEMINI_API_KEY || '').trim()
  if (!apiKey) {
    throw Object.assign(new Error(accountTier === 'free' ? 'Gemini Free-tier TTS API key is not configured.' : 'Gemini Paid TTS API key is not configured.'), {
      code: 'gemini_tts_not_configured',
      status: 503,
    })
  }
  const useInteractionsApi = /^gemini-3\.8-/i.test(normalizedModel)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  let response
  try {
    if (useInteractionsApi) {
      response = await fetchImpl(
        'https://generativelanguage.googleapis.com/v1beta/interactions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            model,
            input: [
              {
                type: 'user_input',
                content: [
                  {
                    type: 'text',
                    text: String(script || ''),
                    ...(style ? { annotations: [{ type: 'speech_metadata', style }] } : {}),
                  },
                ],
              },
            ],
            response_format: {
              type: 'audio',
              mime_type: 'audio/wav',
            },
            generation_config: {
              speech_config: [{ voice: voiceId }],
            },
          }),
          signal: controller.signal,
        },
      )
    } else {
      const prompt = style
        ? `Speak in ${languageCode} (${style}):\n${script}`
        : script
      response = await fetchImpl(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: voiceId },
                },
              },
            },
          }),
          signal: controller.signal,
        },
      )
    }
  } catch (error) {
    throw Object.assign(new Error('Gemini TTS request failed.'), {
      code: error?.name === 'AbortError' ? 'gemini_tts_timeout' : 'gemini_tts_network_error',
      status: 502,
    })
  } finally {
    clearTimeout(timer)
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const providerCode = String(payload?.error?.status || '').trim()
    const providerMessage = String(payload?.error?.message || '').trim()
    const quotaExhausted = response.status === 429 || providerCode === 'RESOURCE_EXHAUSTED'
    const accessDenied = response.status === 401 || response.status === 403
    if (accountTier === 'free' && quotaExhausted) {
      throw Object.assign(
        new Error('Gemini Free TTS quota is exhausted. No Paid key was used.'),
        { code: 'gemini_free_quota_exhausted', status: 429 },
      )
    }
    if (accountTier === 'free' && accessDenied) {
      throw Object.assign(
        new Error('Gemini Free TTS access was denied for the configured Free key. No Paid key was used.'),
        { code: 'gemini_free_access_denied', status: response.status },
      )
    }
    throw Object.assign(
      new Error(providerMessage || `Gemini TTS failed with status ${response.status}.`),
      { code: 'gemini_tts_failed', status: response.status >= 400 && response.status < 500 ? 400 : 502 },
    )
  }
  if (useInteractionsApi) {
    const audioOut = extractInteractionsAudio(payload)
    if (audioOut?.data) {
      return normalizeGeminiAudio(audioOut.data, audioOut.mimeType)
    }
  }
  const parts = payload?.candidates?.[0]?.content?.parts || []
  const audioPart = parts.find((part) => part?.inlineData?.data)
  if (!audioPart) {
    throw Object.assign(new Error('Gemini TTS response did not contain audio data.'), {
      code: 'gemini_tts_invalid_response',
      status: 502,
    })
  }
  return normalizeGeminiAudio(audioPart.inlineData.data, audioPart.inlineData.mimeType)
}

async function callSarvamTts({
  model,
  voiceId,
  languageCode,
  script,
  pace,
  pitch,
  temperature,
  env,
  fetchImpl,
  timeoutMs,
}) {
  const apiKey = String(env.SARVAM_API_KEY || '').trim()
  if (!apiKey) {
    throw Object.assign(new Error('Sarvam TTS API key is not configured.'), {
      code: 'sarvam_tts_not_configured',
      status: 503,
    })
  }
  if (String(script || '').length > SARVAM_MAX_REST_CHARACTERS) {
    throw Object.assign(new Error(`Sarvam REST TTS supports at most ${SARVAM_MAX_REST_CHARACTERS} characters.`), {
      code: 'sarvam_tts_script_too_long',
      status: 400,
    })
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  let response
  try {
    response = await fetchImpl('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': apiKey,
      },
      body: JSON.stringify({
        inputs: [String(script)],
        target_language_code: languageCode,
        speaker: voiceId,
        model,
        speech_sample_rate: 24000,
        enable_preprocessing: true,
        ...(pace != null ? { pace: Number(pace) } : {}),
        ...(pitch != null ? { pitch: Number(pitch) } : {}),
        ...(temperature != null ? { temperature: Number(temperature) } : {}),
      }),
      signal: controller.signal,
    })
  } catch (error) {
    throw Object.assign(new Error('Sarvam TTS request failed.'), {
      code: error?.name === 'AbortError' ? 'sarvam_tts_timeout' : 'sarvam_tts_network_error',
      status: 502,
    })
  } finally {
    clearTimeout(timer)
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    throw Object.assign(
      new Error(payload?.error?.message || payload?.message || `Sarvam TTS failed with status ${response.status}.`),
      { code: 'sarvam_tts_failed', status: response.status >= 400 && response.status < 500 ? 400 : 502 },
    )
  }
  const base64Audio = payload?.audios?.[0]
  if (!base64Audio) {
    throw Object.assign(new Error('Sarvam TTS response did not contain audio data.'), {
      code: 'sarvam_tts_invalid_response',
      status: 502,
    })
  }
  const audioBuffer = Buffer.from(String(base64Audio), 'base64')
  if (!audioBuffer.length) {
    throw Object.assign(new Error('Sarvam TTS returned empty audio.'), {
      code: 'sarvam_tts_empty_audio',
      status: 502,
    })
  }
  return {
    audioBuffer,
    mimeType: 'audio/wav',
  }
}

export async function synthesizeVoiceAudition({
  provider,
  model,
  voiceId,
  languageCode,
  script,
  style,
  pace,
  pitch,
  temperature,
  allowProviderCall,
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  const permitted = typeof allowProviderCall === 'boolean'
    ? allowProviderCall
    : (isVoiceAuditionsEnabled(env) || isVideoSceneTtsEnabled(env))
  if (!permitted) {
    throw Object.assign(new Error('AI voice provider calls are disabled by server configuration.'), {
      code: 'provider_calls_disabled',
      status: 503,
    })
  }
  if (provider === 'gemini') {
    return callGeminiTts({ model, voiceId, languageCode, script, style, env, fetchImpl, timeoutMs })
  }
  if (provider === 'sarvam') {
    return callSarvamTts({ model, voiceId, languageCode, script, pace, pitch, temperature, env, fetchImpl, timeoutMs })
  }
  throw Object.assign(new Error('Unsupported TTS provider.'), {
    code: 'invalid_tts_provider',
    status: 400,
  })
}
