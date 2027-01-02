import { randomUUID } from 'node:crypto'
import { createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { mkdir, mkdtemp, open, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import { EdgeTTS } from 'node-edge-tts'
import ffmpegPath from 'ffmpeg-static'
import { Client, handle_file } from '@gradio/client'
import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { google } from 'googleapis'
import sharp from 'sharp'
import { findAiVoice } from './aiVoiceCatalog.js'
import { appendPermanentContactDetails } from './contactFooter.js'
import { isVideoSceneTtsEnabled, synthesizeVoiceAudition } from './aiVoiceProviders.js'
import { resolveLatinFontPath } from './shortThreeParagraph.js'

const FORMAT_SPECS = {
  short: { aspect: '9:16', width: 1080, height: 1920, defaultDuration: 60, min: 24, max: 180 },
  long: { aspect: '16:9', width: 1920, height: 1080, defaultDuration: 600, min: 300, max: 1200 },
}

export function videoSpec(videoFormat, durationSeconds) {
  const format = FORMAT_SPECS[videoFormat] || FORMAT_SPECS.short
  const requested = Number(durationSeconds) || format.defaultDuration
  return {
    ...format,
    videoFormat: videoFormat === 'long' ? 'long' : 'short',
    durationSeconds: Math.max(format.min, Math.min(format.max, requested)),
  }
}

export function validateVideoJobInput(input) {
  const videoFormat = input?.videoFormat === 'long' ? 'long' : 'short'
  const rawMode = String(input?.videoMode || '').trim()
  const videoMode = rawMode === 'intro-outro-anime' || rawMode === 'face-free-scenes' || rawMode === 'hybrid-face-scenes'
    ? rawMode
    : 'full-face-lipsync'
  const spec = videoSpec(videoFormat, input?.durationSeconds)
  const avatarId = String(input?.avatarId || '').trim()
  if (avatarId && !/^[a-f0-9]{24}$/i.test(avatarId)) {
    throw Object.assign(new Error('Choose an approved PublicMedia avatar.'), { code: 'invalid_avatar' })
  }
  return {
    videoFormat,
    videoMode,
    durationSeconds: spec.durationSeconds,
    avatarId,
    postId: String(input?.postId || '').trim(),
  }
}

export function estimateNarrationDuration(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 2.05))
}

export function splitVideoScenes(narration, spec, headings = [], options = {}) {
  const maxSceneSeconds = (options?.videoMode === 'face-free-scenes' || options?.videoMode === 'hybrid-face-scenes') ? 30 : 150
  const paragraphs = String(narration || '').split(/\n{2,}/).map((item) => item.trim()).filter(Boolean)
  const scenes = []
  let current = []
  let currentHeading = headings[0] || 'मुख्य भाग'
  let headingIndex = 0
  const flush = () => {
    const text = current.join('\n\n').trim()
    if (!text) return
    scenes.push({
      order: scenes.length,
      heading: currentHeading,
      narration: text,
      estimatedDuration: estimateNarrationDuration(text),
      status: 'pending',
    })
    current = []
  }
  for (const paragraph of paragraphs) {
    const paragraphDuration = estimateNarrationDuration(paragraph)
    if (paragraphDuration > maxSceneSeconds) {
      flush()
      const sentences = paragraph.split(/(?<=[।!?])\s+/).filter(Boolean)
      for (const sentence of sentences) {
        if (estimateNarrationDuration([...current, sentence].join(' ')) > maxSceneSeconds) flush()
        current.push(sentence)
      }
    } else if (estimateNarrationDuration([...current, paragraph].join('\n\n')) > maxSceneSeconds) {
      flush()
      headingIndex += 1
      currentHeading = headings[headingIndex] || `भाग ${headingIndex + 1}`
      current.push(paragraph)
    } else {
      current.push(paragraph)
    }
  }
  flush()
  const desired = Math.max(1, Math.ceil(spec.durationSeconds / maxSceneSeconds))
  if (spec.videoFormat === 'short' && scenes.length > 1) {
    return [{ ...scenes[0], narration: scenes.map((scene) => scene.narration).join('\n\n'), estimatedDuration: estimateNarrationDuration(narration) }]
  }
  if (!scenes.length) throw Object.assign(new Error('The narration script is empty.'), { code: 'empty_video_script' })
  if (scenes.length < desired) {
    return scenes.map((scene) => scene)
  }
  return scenes
}

export function buildSrt(subtitles, offsetSeconds = 0) {
  const stamp = (milliseconds) => {
    const safe = Math.max(0, Math.round(milliseconds))
    const hours = Math.floor(safe / 3600000)
    const minutes = Math.floor((safe % 3600000) / 60000)
    const seconds = Math.floor((safe % 60000) / 1000)
    const ms = safe % 1000
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')},${String(ms).padStart(3, '0')}`
  }
  return subtitles.map((cue, index) => {
    const start = Number(cue.start || 0) + offsetSeconds * 1000
    const end = Math.max(start + 400, Number(cue.end || cue.start || 0) + offsetSeconds * 1000)
    return `${index + 1}\n${stamp(start)} --> ${stamp(end)}\n${String(cue.part || '').trim()}\n`
  }).join('\n')
}

async function run(command, args, options = {}) {
  const { timeoutMs = 120_000, ...spawnOptions } = options
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], ...spawnOptions })
    let stderr = ''
    let settled = false
    const timer = timeoutMs > 0
      ? setTimeout(() => {
          if (settled) return
          settled = true
          try { child.kill('SIGKILL') } catch {}
          reject(Object.assign(new Error(`FFmpeg timed out after ${timeoutMs}ms.`), { code: 'render_timeout', stderr }))
        }, timeoutMs)
      : null
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString()
      if (stderr.length > 16000) stderr = stderr.slice(-16000)
    })
    child.on('error', (error) => {
      if (settled) return
      settled = true
      if (timer) clearTimeout(timer)
      reject(error)
    })
    child.on('close', (code) => {
      if (settled) return
      settled = true
      if (timer) clearTimeout(timer)
      if (code === 0) resolve()
      else reject(Object.assign(new Error(`FFmpeg failed with code ${code}.`), { code: 'render_failed', stderr }))
    })
  })
}

export async function probeMediaDuration(mediaPath) {
  const binary = getFfmpegPath()
  return new Promise((resolve, reject) => {
    const child = spawn(binary, ['-hide_banner', '-i', mediaPath, '-f', 'null', '-'], {
      stdio: ['ignore', 'ignore', 'pipe'],
    })
    let stderr = ''
    child.stderr.on('data', (chunk) => {
      stderr = `${stderr}${chunk.toString()}`.slice(-32000)
    })
    child.on('error', reject)
    child.on('close', (code) => {
      const match = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/)
      if (match) {
        resolve(Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]))
        return
      }
      reject(Object.assign(new Error(`Could not determine media duration${code === 0 ? '' : ` (FFmpeg ${code})`}.`), {
        code: 'media_duration_unavailable',
      }))
    })
  })
}

export async function validateAudioFile(mediaPath) {
  const binary = getFfmpegPath()
  return new Promise((resolve, reject) => {
    const child = spawn(binary, ['-hide_banner', '-i', mediaPath, '-f', 'null', '-'], {
      stdio: ['ignore', 'ignore', 'pipe'],
    })
    let stderr = ''
    child.stderr.on('data', (chunk) => {
      stderr = `${stderr}${chunk.toString()}`.slice(-32000)
    })
    child.on('error', reject)
    child.on('close', (code) => {
      const durMatch = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/)
      const durationSeconds = durMatch
        ? Number(durMatch[1]) * 3600 + Number(durMatch[2]) * 60 + Number(durMatch[3])
        : 0
      const streamMatch = stderr.match(/Audio:\s*([^\s(,]+).*?(\d+)\s*Hz,\s*([^,\r\n]+)/i)
      const codec = streamMatch ? String(streamMatch[1]) : ''
      const sampleRate = streamMatch ? Number(streamMatch[2]) : 0
      const channelLabel = streamMatch ? String(streamMatch[3]).toLowerCase() : ''
      const channels = channelLabel.includes('stereo')
        ? 2
        : channelLabel.includes('mono')
          ? 1
          : Number((channelLabel.match(/(\d+)\s*channels?/i) || [])[1] || 0)
      if (code !== 0 || !Number.isFinite(durationSeconds) || durationSeconds <= 0.1 || !sampleRate || !channels) {
        reject(Object.assign(new Error('Audio file failed FFmpeg validation.'), {
          code: 'invalid_audio_file',
        }))
        return
      }
      resolve({
        valid: true,
        durationSeconds,
        sampleRate,
        channels,
        codec,
      })
    })
  })
}

export function verifyAudioVisualSync({ audioDurationSec, visualDurationSec, cues = [] }) {
  const issues = []
  const audioDur = Number(audioDurationSec)
  const visualDur = Number(visualDurationSec)
  if (!Number.isFinite(audioDur) || audioDur <= 0.1) {
    issues.push('audio_duration_invalid')
  }
  if (!Number.isFinite(visualDur) || (Number.isFinite(audioDur) && visualDur < audioDur - 0.25)) {
    issues.push('visual_ends_before_audio')
  }
  if (Array.isArray(cues) && cues.length > 0) {
    let prevEnd = -1
    for (const cue of cues) {
      const start = Number(cue?.start)
      const end = Number(cue?.end)
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start) {
        issues.push('subtitle_timestamp_invalid')
        break
      }
      if (start < prevEnd) {
        issues.push('subtitle_overlap')
        break
      }
      prevEnd = end
    }
    if (Number.isFinite(audioDur) && prevEnd > Math.round(audioDur * 1000) + 500) {
      issues.push('subtitle_exceeds_audio_duration')
    }
  }
  return {
    ok: issues.length === 0,
    issues,
    audioDurationSec: Number.isFinite(audioDur) ? audioDur : 0,
    visualDurationSec: Number.isFinite(visualDur) ? visualDur : 0,
    cueCount: Array.isArray(cues) ? cues.length : 0,
  }
}

export async function trimAudio(inputPath, outputPath, maxDurationSeconds) {
  const duration = Number(maxDurationSeconds)
  if (!Number.isFinite(duration) || duration <= 0) {
    throw Object.assign(new Error('Audio trim duration must be positive.'), { code: 'invalid_audio_trim_duration' })
  }
  await run(getFfmpegPath(), [
    '-y', '-i', inputPath, '-t', String(duration),
    '-vn', '-c:a', 'libmp3lame', '-b:a', '160k', outputPath,
  ])
  await probeMedia(outputPath)
  const trimmedDuration = await probeMediaDuration(outputPath)
  if (!Number.isFinite(trimmedDuration) || trimmedDuration <= 0 || trimmedDuration > duration) {
    throw Object.assign(new Error('Trimmed audio duration could not be verified safely.'), {
      code: 'trimmed_audio_duration_unverified',
    })
  }
  return { path: outputPath, duration: trimmedDuration }
}

export function getFfmpegPath() {
  const candidates = [
    process.env.FFMPEG_PATH,
    ffmpegPath,
    path.join(process.cwd(), 'node_modules', 'ffmpeg-static', 'ffmpeg'),
    path.join(process.cwd(), 'cms', 'node_modules', 'ffmpeg-static', 'ffmpeg'),
    '/var/task/node_modules/ffmpeg-static/ffmpeg',
    '/var/task/cms/node_modules/ffmpeg-static/ffmpeg',
    path.join(process.cwd(), 'node_modules', 'ffmpeg-static', 'ffmpeg.exe'),
    path.join(process.cwd(), 'cms', 'node_modules', 'ffmpeg-static', 'ffmpeg.exe'),
  ].filter(Boolean)
  const existing = candidates.find((candidate) => existsSync(candidate))
  if (!existing) {
    throw Object.assign(new Error(`FFmpeg binary is unavailable. Checked ${candidates.join(', ')}`), { code: 'ffmpeg_unavailable' })
  }
  return existing
}

export async function probeMedia(mediaPath) {
  const binary = getFfmpegPath()
  const details = await stat(mediaPath)
  if (!details.size) throw Object.assign(new Error('Generated media is empty.'), { code: 'empty_media' })
  await run(binary, ['-v', 'error', '-i', mediaPath, '-f', 'null', '-'])
  return { path: mediaPath, bytes: details.size }
}

function r2(env = process.env) {
  const bucket = String(env.R2_BUCKET || '').trim()
  const endpoint = String(env.R2_ENDPOINT || '').trim()
  const accessKeyId = String(env.R2_ACCESS_KEY_ID || '').trim()
  const secretAccessKey = String(env.R2_SECRET_ACCESS_KEY || '').trim()
  if (!bucket || !endpoint || !accessKeyId || !secretAccessKey) return null
  return {
    bucket,
    client: new S3Client({
      region: String(env.R2_REGION || 'auto').trim() || 'auto',
      endpoint,
      forcePathStyle: true,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    }),
  }
}

export async function downloadR2Object(objectKey, outputPath, env = process.env) {
  const storage = r2(env)
  if (!storage) throw Object.assign(new Error('R2 media storage is not configured.'), { code: 'r2_not_configured' })
  const key = String(objectKey || '').replace(/^\/+/, '')
  if (!key) throw Object.assign(new Error('R2 object key is required.'), { code: 'media_download_failed' })
  try {
    const object = await storage.client.send(new GetObjectCommand({
      Bucket: storage.bucket,
      Key: key,
    }))
    if (!object.Body || typeof object.Body.transformToByteArray !== 'function') {
      throw new Error('R2 returned an unreadable object body.')
    }
    const bytes = Buffer.from(await object.Body.transformToByteArray())
    if (!bytes.length) throw new Error('R2 returned an empty object.')
    await mkdir(path.dirname(outputPath), { recursive: true })
    await writeFile(outputPath, bytes)
    return { key, path: outputPath, bytes: bytes.length }
  } catch (error) {
    const s3Code = String(error?.Code || error?.name || '').trim()
    const detail = s3Code ? ` (${s3Code})` : ''
    throw Object.assign(
      new Error(`R2 media download failed for ${key}${detail}.`),
      { code: 'media_download_failed', cause: error },
    )
  }
}

export async function putR2RecoveryObject(objectKey, payloadObj, env = process.env) {
  const storage = r2(env)
  if (!storage) throw Object.assign(new Error('R2 media storage is not configured.'), { code: 'r2_not_configured' })
  const key = String(objectKey || '').replace(/^\/+/, '')
  if (!key) throw Object.assign(new Error('R2 recovery object key is required.'), { code: 'media_upload_failed' })
  const body = Buffer.from(JSON.stringify(payloadObj), 'utf8')
  await storage.client.send(new PutObjectCommand({
    Bucket: storage.bucket,
    Key: key,
    Body: body,
    ContentType: 'application/json',
    CacheControl: 'no-store',
  }))
  return { key, bytes: body.length }
}

export async function getR2RecoveryObject(objectKey, env = process.env) {
  const storage = r2(env)
  if (!storage) return null
  const key = String(objectKey || '').replace(/^\/+/, '')
  if (!key) return null
  try {
    const object = await storage.client.send(new GetObjectCommand({
      Bucket: storage.bucket,
      Key: key,
    }))
    if (!object.Body || typeof object.Body.transformToByteArray !== 'function') return null
    const text = Buffer.from(await object.Body.transformToByteArray()).toString('utf8')
    return JSON.parse(text)
  } catch (error) {
    const s3Code = String(error?.Code || error?.name || '').trim()
    const status = Number(error?.$metadata?.httpStatusCode || 0)
    if (s3Code === 'NoSuchKey' || s3Code === 'NotFound' || status === 404) return null
    throw error
  }
}

export async function headR2Object(objectKey, env = process.env) {
  const storage = r2(env)
  if (!storage) throw Object.assign(new Error('R2 media storage is not configured.'), { code: 'r2_not_configured' })
  const key = String(objectKey || '').replace(/^\/+/, '')
  if (!key) throw Object.assign(new Error('R2 object key is required.'), { code: 'media_head_failed' })
  try {
    const object = await storage.client.send(new HeadObjectCommand({
      Bucket: storage.bucket,
      Key: key,
    }))
    return {
      key,
      contentType: String(object.ContentType || ''),
      contentLength: Number(object.ContentLength || 0),
      eTag: String(object.ETag || ''),
      lastModified: object.LastModified ? object.LastModified.toISOString() : '',
    }
  } catch (error) {
    const httpStatus = error?.$metadata?.httpStatusCode
    const awsCode = error?.Code || error?.name || ''
    const detailParts = [httpStatus ? `HTTP ${httpStatus}` : '', awsCode].filter(Boolean)
    const detail = detailParts.length ? ` (${detailParts.join(' ')})` : ''
    throw Object.assign(
      new Error(`R2 media verification failed for ${key}${detail}.`),
      { code: 'media_head_failed', cause: error },
    )
  }
}

export async function uploadPublicMediaR2Object({ buffer, filename, contentType }) {
  const storage = r2()
  if (!storage) return null
  const rawName = path.basename(String(filename || 'asset.bin'))
  const extMatch = rawName.match(/\.(jpe?g|png|webp|mp4)$/i)
  const ext = extMatch ? extMatch[1].toLowerCase().replace('jpeg', 'jpg') : 'bin'
  const stem = rawName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'asset'
  const safeName = `${stem}-${randomUUID().slice(0, 8)}.${ext}`
  const key = `aheadterra/media/public/${safeName}`
  await storage.client.send(new PutObjectCommand({
    Bucket: storage.bucket,
    Key: key,
    Body: buffer,
    ContentType: contentType,
  }))
  return {
    filename: safeName,
    key,
    url: `https://media.aheadterra.com/${key}`,
  }
}

export async function uploadVideoArtifact(filePath, contentType) {
  const storage = r2()
  if (!storage) throw Object.assign(new Error('R2 media storage is not configured.'), { code: 'r2_not_configured' })
  const filename = path.basename(filePath)
  const key = `aheadterra/video/public/${randomUUID()}/${filename}`
  await storage.client.send(new PutObjectCommand({
    Bucket: storage.bucket,
    Key: key,
    Body: readFileSync(filePath),
    ContentType: contentType,
  }))
  return { key, url: `https://media.aheadterra.com/${key}` }
}

export async function synthesizeHindiAudio(text, outputPath) {
  const voice = process.env.VIDEO_TTS_HINDI_VOICE || 'hi-IN-MadhurNeural'
  const tts = new EdgeTTS({
    voice,
    lang: 'hi-IN',
    saveSubtitles: true,
    timeout: Number(process.env.VIDEO_TTS_TIMEOUT_MS || 90000),
  })
  await tts.ttsPromise(String(text), outputPath)
  await probeMedia(outputPath)
  const subtitleJson = `${outputPath}.json`
  const cues = JSON.parse(await readFile(subtitleJson, 'utf8'))
  return { audioPath: outputPath, subtitleJson, cues, timingMode: 'exact-edge' }
}

export function buildApproximateSubtitleCues(text, durationSeconds) {
  const normalized = String(text || '').replace(/\s+/g, ' ').trim()
  if (!normalized) return []
  const totalMs = Math.max(400, Math.round(Number(durationSeconds || 1) * 1000))
  const parts = normalized.split(/(?<=[।.!?,;:])\s+/).map((item) => item.trim()).filter(Boolean)
  const segments = parts.length ? parts : [normalized]
  const totalChars = segments.reduce((sum, part) => sum + Math.max(1, part.length), 0)
  let cursor = 0
  return segments.map((part, index) => {
    const share = Math.round((Math.max(1, part.length) / totalChars) * totalMs)
    const start = cursor
    const end = index === segments.length - 1
      ? Math.max(start + 400, totalMs)
      : Math.max(start + 400, Math.min(totalMs, start + share))
    cursor = end
    return { start, end, part }
  })
}

export async function synthesizeJobSceneAudio(
  text,
  outputPath,
  {
    voiceConfig = null,
    env = process.env,
    fetchImpl = fetch,
    synthesizeVoiceFn = synthesizeVoiceAudition,
    probeDurationFn = probeMediaDuration,
  } = {},
) {
  if (!voiceConfig?.provider) {
    return synthesizeHindiAudio(text, outputPath)
  }
  const voice = findAiVoice(voiceConfig.provider, voiceConfig.model, voiceConfig.voiceId, voiceConfig.languageKind)
  if (!voice) {
    throw Object.assign(new Error('Locked job voice was not found in the official catalog.'), {
      code: 'invalid_voice_selection',
      status: 400,
    })
  }
  if (synthesizeVoiceFn === synthesizeVoiceAudition && !isVideoSceneTtsEnabled(env)) {
    throw Object.assign(new Error('AI video scene TTS is disabled by server configuration.'), {
      code: 'provider_calls_disabled',
      status: 503,
    })
  }
  const synthesized = await synthesizeVoiceFn({
    provider: voice.provider,
    model: voice.model,
    voiceId: voice.voiceId,
    languageCode: voice.languageCode,
    script: String(text || '').trim(),
    style: voice.style,
    allowProviderCall: synthesizeVoiceFn === synthesizeVoiceAudition ? isVideoSceneTtsEnabled(env) : true,
    env,
    fetchImpl,
  })
  if (outputPath.endsWith('.mp3') && synthesized.mimeType !== 'audio/mpeg') {
    const wavPath = `${outputPath}.wav`
    await writeFile(wavPath, synthesized.audioBuffer)
    await run(getFfmpegPath(), ['-y', '-i', wavPath, '-c:a', 'libmp3lame', '-b:a', '160k', outputPath])
  } else {
    await writeFile(outputPath, synthesized.audioBuffer)
  }
  const durationSeconds = await probeDurationFn(outputPath)
  const cues = buildApproximateSubtitleCues(text, durationSeconds)
  return {
    audioPath: outputPath,
    durationSeconds,
    cues,
    timingMode: 'approximate',
    voiceConfig: voice,
  }
}

function videoFilter(spec) {
  return `scale=${spec.width}:${spec.height}:force_original_aspect_ratio=decrease,pad=${spec.width}:${spec.height}:(ow-iw)/2:(oh-ih)/2:color=0x0f172a,format=yuv420p`
}

export function resolveCaptionFontsDir(overrideDir = '') {
  if (overrideDir) {
    const cleanOverride = path.resolve(String(overrideDir))
    const candidateFont = path.join(cleanOverride, 'NotoSans-Bold.ttf')
    if (!existsSync(candidateFont)) {
      throw Object.assign(
        new Error(`Burned-subtitle font NotoSans-Bold.ttf is missing in ${cleanOverride}.`),
        { code: 'caption_font_missing', status: 500 },
      )
    }
    return cleanOverride
  }
  const candidates = [
    path.resolve(process.cwd(), 'assets/fonts'),
    path.resolve(process.cwd(), 'cms/assets/fonts'),
    path.dirname(resolveLatinFontPath()),
  ]
  for (const dir of candidates) {
    if (dir && existsSync(path.join(dir, 'NotoSans-Bold.ttf'))) {
      return dir
    }
  }
  throw Object.assign(
    new Error(`Burned-subtitle font NotoSans-Bold.ttf could not be found. Searched: ${candidates.join(', ')}`),
    { code: 'caption_font_missing', status: 500 },
  )
}

function xmlEscape(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function ensureCaptionFontconfig(overrideFontsDir = '') {
  const fontsDir = resolveCaptionFontsDir(overrideFontsDir)
  const latinFontPath = path.join(fontsDir, 'NotoSans-Bold.ttf')
  const configDir = path.join(tmpdir(), 'aheadterra-fontconfig')
  const cacheDir = path.join(tmpdir(), 'aheadterra-fontconfig-cache')
  const fontconfigPath = path.join(configDir, 'fonts.conf')
  const xml = [
    '<?xml version="1.0"?>',
    '<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">',
    '<fontconfig>',
    `  <dir>${xmlEscape(fontsDir)}</dir>`,
    `  <cachedir>${xmlEscape(cacheDir)}</cachedir>`,
    '  <alias>',
    '    <family>Noto Sans</family>',
    '    <prefer>',
    '      <family>Noto Sans</family>',
    '    </prefer>',
    '  </alias>',
    '  <alias>',
    '    <family>sans-serif</family>',
    '    <prefer>',
    '      <family>Noto Sans</family>',
    '    </prefer>',
    '  </alias>',
    '</fontconfig>',
    '',
  ].join('\n')
  try {
    mkdirSync(configDir, { recursive: true })
    mkdirSync(cacheDir, { recursive: true })
    writeFileSync(fontconfigPath, xml, 'utf8')
  } catch (err) {
    throw Object.assign(
      new Error(`Failed to configure fontconfig for burned subtitles: ${err?.message || err}`),
      { code: 'caption_fontconfig_failed', status: 500 },
    )
  }
  return {
    fontconfigPath,
    configDir,
    cacheDir,
    fontsDir,
    latinFontPath,
  }
}

export function buildCaptionFfmpegEnv(overrideFontsDir = '') {
  const { fontconfigPath, configDir } = ensureCaptionFontconfig(overrideFontsDir)
  return {
    ...process.env,
    FONTCONFIG_FILE: fontconfigPath,
    FONTCONFIG_PATH: configDir,
  }
}

const NON_YOUTUBE_BURN_TARGETS = new Set([
  'facebook-page',
  'instagram-reels',
  'threads',
  'linkedin',
  'x',
  'pinterest-video-pin',
  'telegram-channel',
  'whatsapp-status',
  'download-mp4',
  'aheadterra-blog',
  'other',
])

function ffmpegFilterPath(filePath) {
  return filePath
    .replace(/\\/g, '/')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\\\'")
}

export function shouldBurnCaptionsForTargets(job = {}) {
  if (job?.burnSubtitles === false) return false
  const targets = Array.isArray(job?.publishTargets)
    ? job.publishTargets.map((item) => String(item || '').trim().toLowerCase()).filter(Boolean)
    : []
  if (!targets.length) return true
  const hasNonYouTube = targets.some((target) => NON_YOUTUBE_BURN_TARGETS.has(target))
  if (hasNonYouTube) return true
  if (targets.includes('youtube')) return false
  return true
}

export function buildBurnedCaptionFilter(
  srtPath,
  spec = {},
  { fontsDir = '' } = {},
) {
  const cleanSrt = String(srtPath || '').trim()
  if (!cleanSrt) return ''
  const resolvedFontsDir = resolveCaptionFontsDir(fontsDir)
  const isShort = spec?.videoFormat === 'short'
  const style = [
    'FontName=Noto Sans',
    `FontSize=${isShort ? 15 : 18}`,
    'Bold=-1',
    'PrimaryColour=&H00FFFFFF',
    'OutlineColour=&H00111111',
    'BackColour=&H80000000',
    'BorderStyle=1',
    'Outline=2',
    'Shadow=1',
    'Alignment=2',
    `MarginL=${isShort ? 28 : 36}`,
    `MarginR=${isShort ? 28 : 36}`,
    `MarginV=${isShort ? 52 : 28}`,
    'WrapStyle=0',
  ].join(',')
  const fontsPart = `:fontsdir='${ffmpegFilterPath(resolvedFontsDir)}'`
  return `subtitles='${ffmpegFilterPath(cleanSrt)}'${fontsPart}:force_style='${style}'`
}

export async function renderAnimeScene({ avatarPath, audioPath, srtPath, outputPath, spec, burnSubtitles = true }) {
  const video = videoFilter(spec)
  const shouldBurn = Boolean(burnSubtitles && srtPath)
  const filters = [
    video,
    `zoompan=z='min(zoom+0.0012,1.08)':d=1:s=${spec.width}x${spec.height}:fps=30`,
    ...(shouldBurn ? [buildBurnedCaptionFilter(srtPath, spec)] : []),
  ].join(',')
  await run(getFfmpegPath(), [
    '-y', '-loop', '1', '-i', avatarPath, '-i', audioPath,
    '-vf', filters,
    '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23',
    '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outputPath,
  ], shouldBurn ? { env: buildCaptionFfmpegEnv() } : {})
  return probeMedia(outputPath)
}

export async function renderFaceFreeScene({
  visualPath,
  isVideo = false,
  audioPath,
  bgmPath = '',
  bgmVolume = 0.1,
  srtPath = '',
  burnSubtitles = true,
  outputPath,
  spec,
}) {
  const durationSec = Math.max(0.5, await probeMediaDuration(audioPath))
  const dur = durationSec.toFixed(3)
  const halfWidth = Math.max(2, Math.round(spec.width / 2))
  const halfHeight = Math.max(2, Math.round(spec.height / 2))
  const halfFilter = spec.videoFormat === 'short'
    ? `scale=${halfWidth}:${halfHeight}:force_original_aspect_ratio=increase,crop=${halfWidth}:${halfHeight}`
    : `scale=${halfWidth}:${halfHeight}:force_original_aspect_ratio=decrease,pad=${halfWidth}:${halfHeight}:(ow-iw)/2:(oh-ih)/2:color=0x0f172a`
  const videoSteps = isVideo
    ? [videoFilter(spec), 'fps=24', 'setsar=1']
    : [
        halfFilter,
        `zoompan=z='min(zoom+0.0012,1.08)':d=1:s=${halfWidth}x${halfHeight}:fps=24`,
        `scale=${spec.width}:${spec.height}:flags=fast_bilinear`,
        'format=yuv420p',
        'setsar=1',
      ]
  const shouldBurn = Boolean(burnSubtitles && srtPath)
  if (shouldBurn) {
    videoSteps.push(buildBurnedCaptionFilter(srtPath, spec))
  }
  const ffmpegSpawnOpts = shouldBurn ? { env: buildCaptionFfmpegEnv() } : {}
  const vFilter = videoSteps.join(',')
  const inputs = isVideo
    ? ['-y', '-stream_loop', '-1', '-t', dur, '-i', visualPath, '-i', audioPath]
    : ['-y', '-loop', '1', '-t', dur, '-i', visualPath, '-i', audioPath]
  const rawVol = Number(bgmVolume)
  const safeVol = Number.isFinite(rawVol) ? Math.max(0, Math.min(0.5, rawVol)) : 0.1
  if (bgmPath && safeVol > 0) {
    inputs.push('-stream_loop', '-1', '-t', dur, '-i', bgmPath)
    const filterComplex = [
      `[0:v]${vFilter}[v]`,
      `[1:a]aformat=sample_rates=44100:channel_layouts=stereo[narr]`,
      `[2:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=${safeVol}[bgm]`,
      `[narr][bgm]amix=inputs=2:duration=first:dropout_transition=2:normalize=0[aout]`,
    ].join(';')
    await run(getFfmpegPath(), [
      ...inputs,
      '-threads', '2',
      '-filter_complex', filterComplex,
      '-map', '[v]', '-map', '[aout]',
      '-t', dur,
      '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23',
      '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '160k',
      '-movflags', '+faststart', outputPath,
    ], ffmpegSpawnOpts)
    return probeMedia(outputPath)
  }
  await run(getFfmpegPath(), [
    ...inputs,
    '-threads', '2',
    '-vf', vFilter,
    '-map', '0:v:0', '-map', '1:a:0',
    '-t', dur,
    '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23',
    '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '160k',
    '-movflags', '+faststart', outputPath,
  ], ffmpegSpawnOpts)
  return probeMedia(outputPath)
}

export async function discoverSadTalkerEndpoint(client) {
  const info = await client.view_api()
  const candidates = [...Object.entries(info?.named_endpoints || {}), ...Object.entries(info?.unnamed_endpoints || {})]
  const matching = candidates.find(([, endpoint]) => Array.isArray(endpoint?.parameters) && endpoint.parameters.length === 16)
  if (!matching) throw Object.assign(new Error('SadTalker API schema is unavailable.'), { code: 'sadtalker_schema_unavailable' })
  const [rawName] = matching
  return rawName === '0' ? 0 : rawName
}

function unwrapGradioVideo(result) {
  const candidates = Array.isArray(result?.data) ? result.data : [result?.data]
  const candidate = candidates.find((item) => item?.url || item?.path || typeof item === 'string')
  if (!candidate) return ''
  return typeof candidate === 'string' ? candidate : candidate.url || candidate.path
}

export async function renderLipSyncScene({ avatarPath, audioPath, outputPath, env = process.env }) {
  const space = env.SADTALKER_SPACE || 'vinthony/SadTalker'
  const retries = Math.max(1, Math.min(3, Number(env.SADTALKER_RETRIES || 2)))
  let lastError
  const attemptTimeout = Math.max(15000, Math.min(120000, Number(env.SADTALKER_TIMEOUT_MS || 25000)))
  for (let attempt = 0; attempt < retries; attempt += 1) {
    try {
      const client = await Client.connect(space, env.HF_TOKEN ? { token: env.HF_TOKEN } : undefined)
      const endpoint = await discoverSadTalkerEndpoint(client)
      const prediction = client.predict(endpoint, [
        handle_file(avatarPath),
        handle_file(audioPath),
        'full',
        true,
        false,
        1,
        256,
        0,
        'facevid2vid',
        1,
        false,
        null,
        'pose',
        false,
        150,
        true,
      ])
      const result = await Promise.race([
        prediction,
        new Promise((_, reject) => setTimeout(() => reject(Object.assign(new Error('SadTalker timed out.'), { code: 'sadtalker_timeout' })), attemptTimeout)),
      ])
      const url = unwrapGradioVideo(result)
      if (!url) throw Object.assign(new Error('SadTalker returned no video.'), { code: 'sadtalker_no_output' })
      const response = await fetch(url)
      if (!response.ok) throw Object.assign(new Error('SadTalker output download failed.'), { code: 'sadtalker_download_failed' })
      await writeFile(outputPath, Buffer.from(await response.arrayBuffer()))
      return { ...(await probeMedia(outputPath)), provider: 'sadtalker' }
    } catch (error) {
      lastError = error
      if (attempt + 1 < retries) await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)))
    }
  }
  throw lastError || Object.assign(new Error('SadTalker failed.'), { code: 'sadtalker_failed' })
}

const SYNC_LABS_BASE_URL = 'https://api.sync.so'
const SYNC_LABS_MAX_DURATION_SECONDS = 15
const SYNC_LABS_TERMINAL_STATUSES = new Set(['COMPLETED', 'NO_OP', 'FAILED', 'REJECTED'])
const SYNC_LABS_KNOWN_STATUSES = new Set(['PENDING', 'PROCESSING', ...SYNC_LABS_TERMINAL_STATUSES])

export function validateSyncLabsDuration(durationSeconds) {
  const duration = Number(durationSeconds)
  if (!Number.isFinite(duration) || duration <= 0) {
    throw Object.assign(new Error('Sync Labs test audio has no measurable duration.'), {
      code: 'sync_duration_unavailable',
    })
  }
  if (duration > SYNC_LABS_MAX_DURATION_SECONDS) {
    throw Object.assign(new Error('Sync Labs Test is limited to 15 seconds. Shorten the scene before submitting.'), {
      code: 'sync_duration_exceeded',
    })
  }
  return duration
}

function syncLabsError(response, body) {
  const errorCode = String(body?.errorCode || body?.code || '').trim()
  const status = Number(response?.status || body?.statusCode || 0)
  const message = String(body?.message || body?.error || 'Sync Labs request failed.').trim()
  const paymentOrQuota = status === 402 || /quota|payment|credit|plan_limit|allowance|subscription|billing/i.test(`${errorCode} ${message}`)
  const uncertain = status >= 500
    || errorCode === 'IDEMPOTENCY_OUTCOME_UNKNOWN'
    || errorCode === 'IDEMPOTENCY_IN_PROGRESS'
  return Object.assign(new Error(`${errorCode ? `${errorCode}: ` : ''}${message}`), {
    code: paymentOrQuota
      ? 'sync_quota_or_payment_blocked'
      : uncertain
        ? 'sync_submission_uncertain'
        : 'sync_provider_failed',
    providerErrorCode: errorCode,
    providerStatus: status,
    generationId: body?.generationId ? String(body.generationId) : '',
    retryAfterSeconds: Number(response?.headers?.get?.('Retry-After') || body?.retryAfterSeconds || 0) || 0,
  })
}

async function readSyncLabsResponse(response) {
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw syncLabsError(response, body)
  return {
    ...body,
    _httpStatus: response.status,
    _idempotencyReplayed: response.headers?.get?.('Idempotency-Replayed') === 'true',
  }
}

function requireSyncLabsGeneration(body) {
  if (!body?.id) {
    throw Object.assign(new Error('Sync Labs did not return a generation ID.'), {
      code: 'sync_invalid_response',
    })
  }
  const status = String(body.status || '').toUpperCase()
  if (!SYNC_LABS_KNOWN_STATUSES.has(status)) {
    throw Object.assign(new Error(`Sync Labs returned an unsupported status: ${status || 'missing'}.`), {
      code: 'sync_invalid_response',
    })
  }
  return {
    id: String(body.id),
    status,
    httpStatus: Number(body._httpStatus || 0) || null,
    idempotencyReplayed: body._idempotencyReplayed === true,
    outputUrl: typeof body.outputUrl === 'string' ? body.outputUrl : '',
    outputDuration: Number(body.outputDuration) || 0,
    finishedAt: body.finishedAt ? String(body.finishedAt) : '',
    error: String(body.error || body.message || '').trim(),
    errorCode: String(body.errorCode || '').trim(),
  }
}

export async function submitSyncLabsGeneration({
  imageUrl,
  audioUrl,
  idempotencyKey,
  env = process.env,
  fetchImpl = fetch,
}) {
  const apiKey = String(env.SYNC_API_KEY || '').trim()
  if (!apiKey) throw Object.assign(new Error('Sync Labs is not configured on the CMS server.'), { code: 'sync_not_configured' })
  if (!/^https?:\/\//i.test(imageUrl || '') || !/^https?:\/\//i.test(audioUrl || '')) {
    throw Object.assign(new Error('Sync Labs requires accessible image and audio URLs.'), { code: 'sync_input_url_invalid' })
  }
  if (!/^[A-Za-z0-9._~-]{1,128}$/.test(String(idempotencyKey || ''))) {
    throw Object.assign(new Error('Sync Labs idempotency key is invalid.'), { code: 'sync_idempotency_invalid' })
  }
  const response = await fetchImpl(`${SYNC_LABS_BASE_URL}/v2/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      model: 'sync-3',
      input: [
        { type: 'image', url: imageUrl },
        { type: 'audio', url: audioUrl },
      ],
    }),
  })
  return requireSyncLabsGeneration(await readSyncLabsResponse(response))
}

export async function pollSyncLabsGeneration({
  generationId,
  env = process.env,
  fetchImpl = fetch,
}) {
  const apiKey = String(env.SYNC_API_KEY || '').trim()
  if (!apiKey) throw Object.assign(new Error('Sync Labs is not configured on the CMS server.'), { code: 'sync_not_configured' })
  if (!generationId) throw Object.assign(new Error('Sync Labs generation ID is required.'), { code: 'sync_generation_required' })
  const response = await fetchImpl(`${SYNC_LABS_BASE_URL}/v2/generate/${encodeURIComponent(generationId)}`, {
    method: 'GET',
    headers: { 'x-api-key': apiKey },
    cache: 'no-store',
  })
  return requireSyncLabsGeneration(await readSyncLabsResponse(response))
}

export function syncLabsOutputExpiry(outputUrl) {
  try {
    const url = new URL(outputUrl)
    const explicitExpiry = Number(url.searchParams.get('Expires') || 0)
    if (explicitExpiry > 0) return new Date(explicitExpiry * 1000).toISOString()
    const signedAt = String(url.searchParams.get('X-Amz-Date') || '')
    const expiresIn = Number(url.searchParams.get('X-Amz-Expires') || 0)
    const match = signedAt.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/)
    if (match && expiresIn > 0) {
      const start = Date.parse(`${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}Z`)
      if (Number.isFinite(start)) return new Date(start + expiresIn * 1000).toISOString()
    }
  } catch {}
  return ''
}

export function assertSyncLabsOutputAvailable(outputUrl, expiresAt, now = Date.now()) {
  if (!/^https?:\/\//i.test(String(outputUrl || ''))) {
    throw Object.assign(new Error('Sync Labs completed without an output URL.'), { code: 'sync_output_unavailable' })
  }
  if (expiresAt && Date.parse(expiresAt) <= now) {
    throw Object.assign(new Error('The temporary Sync Labs result URL has expired.'), { code: 'sync_result_expired' })
  }
}

export async function concatAudioFiles(audioPaths, outputPath, { probeDurationFn = probeMediaDuration } = {}) {
  if (!Array.isArray(audioPaths) || audioPaths.length < 1) {
    throw Object.assign(new Error('At least one scene audio file is required to combine.'), {
      code: 'combined_audio_invalid',
      status: 400,
    })
  }
  const directory = path.dirname(outputPath)
  const concatPath = path.join(directory, 'audio-concat.txt')
  await writeFile(
    concatPath,
    audioPaths.map((file) => `file '${file.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'),
  )
  await run(getFfmpegPath(), [
    '-y', '-f', 'concat', '-safe', '0', '-i', concatPath,
    '-c:a', 'pcm_s16le', '-ar', '24000', '-ac', '1',
    outputPath,
  ])
  const durationSeconds = await probeDurationFn(outputPath)
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0.1) {
    throw Object.assign(new Error('Combined audio file failed duration verification.'), {
      code: 'combined_audio_invalid',
      status: 502,
    })
  }
  return { durationSeconds }
}

export async function combineScenes(scenePaths, outputPath, spec) {
  const directory = path.dirname(outputPath)
  const concatPath = path.join(directory, 'concat.txt')
  await writeFile(concatPath, scenePaths.map((file) => `file '${file.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'))
  await run(getFfmpegPath(), [
    '-y', '-f', 'concat', '-safe', '0', '-i', concatPath,
    '-c', 'copy', '-movflags', '+faststart', outputPath,
  ])
  await probeMedia(outputPath)
  return outputPath
}

export async function replaceVideoAudio(videoPath, audioPath, outputPath) {
  const tempOutput = outputPath === videoPath
    ? path.join(path.dirname(outputPath), `muxed-${Date.now()}-${path.basename(outputPath)}`)
    : outputPath
  await run(getFfmpegPath(), [
    '-y',
    '-i', videoPath,
    '-i', audioPath,
    '-map', '0:v:0',
    '-map', '1:a:0',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-shortest',
    '-movflags', '+faststart',
    tempOutput,
  ])
  await probeMedia(tempOutput)
  if (tempOutput !== outputPath) {
    const data = await readFile(tempOutput)
    await writeFile(outputPath, data)
    await unlink(tempOutput).catch(() => {})
  }
  return outputPath
}

export function buildSceneAwareVisualSegments({
  totalDurationSeconds,
  globalVisualPaths,
  sceneDurations,
  sceneVisualSequences = [],
}) {
  const totalDuration = Number(totalDurationSeconds)
  const globalPaths = (globalVisualPaths || []).filter(Boolean)
  const durations = Array.isArray(sceneDurations) ? sceneDurations.map(Number) : []
  if (!Number.isFinite(totalDuration) || totalDuration <= 0 || !globalPaths.length || !durations.length) {
    throw Object.assign(new Error('A positive duration, scene durations, and global visual timeline are required.'), {
      code: 'visual_timeline_invalid',
    })
  }
  if (durations.some((duration) => !Number.isFinite(duration) || duration <= 0)) {
    throw Object.assign(new Error('Every scene must have a verified positive duration.'), {
      code: 'visual_timeline_invalid',
    })
  }

  const globalSegmentDuration = totalDuration / globalPaths.length
  const segments = []
  let sceneStart = 0
  for (let sceneIndex = 0; sceneIndex < durations.length && sceneStart < totalDuration; sceneIndex += 1) {
    const sceneEnd = sceneIndex === durations.length - 1
      ? totalDuration
      : Math.min(totalDuration, sceneStart + durations[sceneIndex])
    const sceneDuration = sceneEnd - sceneStart
    const sequence = sceneVisualSequences[sceneIndex]
    if (sequence !== undefined && sequence !== null) {
      if (!Array.isArray(sequence) || sequence.length !== 3 || sequence.some((visualPath) => !visualPath)) {
        throw Object.assign(new Error(`Scene ${sceneIndex + 1} must have exactly three ordered visual paths.`), {
          code: 'visual_timeline_invalid',
        })
      }
      const segmentDuration = sceneDuration / 3
      for (const visualPath of sequence) {
        segments.push({ visualPath, durationSeconds: segmentDuration })
      }
    } else {
      for (let globalIndex = 0; globalIndex < globalPaths.length; globalIndex += 1) {
        const globalStart = globalIndex * globalSegmentDuration
        const globalEnd = globalIndex === globalPaths.length - 1
          ? totalDuration
          : (globalIndex + 1) * globalSegmentDuration
        const overlap = Math.min(sceneEnd, globalEnd) - Math.max(sceneStart, globalStart)
        if (overlap > 0) {
          segments.push({ visualPath: globalPaths[globalIndex], durationSeconds: overlap })
        }
      }
    }
    sceneStart = sceneEnd
  }

  if (sceneStart < totalDuration && segments.length) {
    segments.push({
      visualPath: globalPaths[globalPaths.length - 1],
      durationSeconds: totalDuration - sceneStart,
    })
  }
  if (!segments.length) {
    throw Object.assign(new Error('The visual timeline contains no renderable segments.'), {
      code: 'visual_timeline_invalid',
    })
  }
  const durationBeforeLast = segments.slice(0, -1).reduce((sum, segment) => sum + segment.durationSeconds, 0)
  segments[segments.length - 1].durationSeconds = totalDuration - durationBeforeLast
  return segments
}

export async function renderVisualTimelineVideo({
  visualPaths,
  visualSegments,
  audioSourcePath,
  subtitlePath = '',
  outputPath,
  spec,
}) {
  const duration = await probeMediaDuration(audioSourcePath)
  const paths = (visualPaths || []).filter(Boolean)
  const segments = Array.isArray(visualSegments)
    ? visualSegments.map((segment) => ({
        visualPath: String(segment?.visualPath || ''),
        durationSeconds: Number(segment?.durationSeconds),
      }))
    : paths.map((visualPath) => ({ visualPath, durationSeconds: duration / paths.length }))
  if (!segments.length) throw Object.assign(new Error('At least one supporting visual is required.'), { code: 'visual_timeline_empty' })
  if (segments.some((segment) => (
    !segment.visualPath || !Number.isFinite(segment.durationSeconds) || segment.durationSeconds <= 0
  ))) {
    throw Object.assign(new Error('Every visual timeline segment needs a path and positive duration.'), {
      code: 'visual_timeline_invalid',
    })
  }
  const requestedDuration = segments.reduce((sum, segment) => sum + segment.durationSeconds, 0)
  if (Math.abs(requestedDuration - duration) > 0.05) {
    throw Object.assign(new Error('Visual timeline segment durations must match the audio duration.'), {
      code: 'visual_timeline_duration_mismatch',
    })
  }
  const durationBeforeLast = segments.slice(0, -1).reduce((sum, segment) => sum + segment.durationSeconds, 0)
  segments[segments.length - 1].durationSeconds = duration - durationBeforeLast
  const directory = path.dirname(outputPath)
  const segmentPaths = []
  for (let index = 0; index < segments.length; index += 1) {
    const segmentPath = path.join(directory, `visual-timeline-${index}.mp4`)
    await run(getFfmpegPath(), [
      '-y',
      '-loop', '1',
      '-t', segments[index].durationSeconds.toFixed(6),
      '-i', segments[index].visualPath,
      '-vf', `${videoFilter(spec)},fps=24`,
      '-an',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-crf', '23',
      '-movflags', '+faststart',
      segmentPath,
    ])
    segmentPaths.push(segmentPath)
  }
  let visualSource = segmentPaths[0]
  if (segmentPaths.length > 1) {
    visualSource = path.join(directory, 'visual-timeline-concat.mp4')
    await combineScenes(segmentPaths, visualSource, spec)
  }
  const tempOutput = `${outputPath}.timeline.mp4`
  const subtitleFilter = subtitlePath ? `,${buildBurnedCaptionFilter(subtitlePath, spec)}` : ''
  const timelineSpawnOpts = subtitlePath ? { env: buildCaptionFfmpegEnv() } : {}
  await run(getFfmpegPath(), [
    '-y',
    '-i', visualSource,
    '-i', audioSourcePath,
    '-vf', `format=yuv420p${subtitleFilter}`,
    '-map', '0:v:0',
    '-map', '1:a:0',
    '-t', duration.toFixed(3),
    '-c:v', 'libx264',
    '-preset', 'ultrafast',
    '-crf', '23',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-movflags', '+faststart',
    tempOutput,
  ], timelineSpawnOpts)
  await readFile(tempOutput).then((buffer) => writeFile(outputPath, buffer))
  return probeMedia(outputPath)
}

export async function createThumbnail(videoPath, outputPath) {
  await run(getFfmpegPath(), [
    '-y', '-ss', '1', '-i', videoPath,
    '-frames:v', '1', '-q:v', '2', outputPath,
  ])
  return probeMedia(outputPath)
}

export async function downloadUrl(url, outputPath) {
  const response = await fetch(url)
  if (!response.ok) throw Object.assign(new Error('Media download failed.'), { code: 'media_download_failed' })
  await mkdir(path.dirname(outputPath), { recursive: true })
  const stream = createWriteStream(outputPath)
  const reader = response.body.getReader()
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      stream.write(Buffer.from(value))
    }
  } finally {
    stream.end()
  }
  await new Promise((resolve, reject) => {
    stream.on('finish', resolve)
    stream.on('error', reject)
  })
  return probeMedia(outputPath)
}

export function normalizeYouTubeUploadTags(rawTags, { maxCount = 30, maxTotalChars = 500 } = {}) {
  const list = Array.isArray(rawTags) ? rawTags : []
  const seen = new Set()
  const out = []
  let totalChars = 0
  for (const item of list) {
    const raw = typeof item === 'string' ? item : (item?.name || item?.tag || '')
    const tag = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 80)
    if (!tag) continue
    const key = tag.toLowerCase()
    if (seen.has(key)) continue
    const addedLen = tag.length + (out.length > 0 ? 1 : 0)
    if (totalChars + addedLen > maxTotalChars) break
    seen.add(key)
    out.push(tag)
    totalChars += addedLen
    if (out.length >= maxCount) break
  }
  return out
}

export const WHATSAPP_CONTACT_DISPLAY = '+91 93362 54564'
export const WHATSAPP_CONTACT_URL = 'https://wa.me/919336254564'
export const CALL_CONTACT_URL = 'tel:+919336254564'
export const CONTACT_BRANDING_FOOTER = `WhatsApp: ${WHATSAPP_CONTACT_URL}\nCall: ${CALL_CONTACT_URL}`

export function computeContactBadgeLayout(spec = {}) {
  const width = Number(spec?.width || 1080)
  const height = Number(spec?.height || 1920)
  const isShort = height > width
  const badgeHeight = isShort ? 56 : 50
  const badgeWidth = isShort ? 330 : 300
  const marginRight = isShort ? 40 : 40
  const marginTop = isShort ? 100 : 36
  const x = Math.max(0, width - badgeWidth - marginRight)
  const y = marginTop
  return { width, height, isShort, badgeWidth, badgeHeight, marginRight, marginTop, x, y }
}

export async function renderBundledTextPng({
  text,
  color = '#FFFFFF',
  fontSize = 24,
  maxWidth = 0,
  align = 'center',
  fontPath = '',
}) {
  const fontsDir = resolveCaptionFontsDir(fontPath ? path.dirname(fontPath) : '')
  const resolvedFont = fontPath && existsSync(fontPath)
    ? fontPath
    : path.join(fontsDir, 'NotoSans-Bold.ttf')
  if (!existsSync(resolvedFont)) {
    throw Object.assign(
      new Error(`Bundled font NotoSans-Bold.ttf is missing at ${resolvedFont}.`),
      { code: 'caption_font_missing', status: 500 },
    )
  }
  const safeSize = Math.max(10, Math.round(Number(fontSize) || 24))
  const markup = `<span foreground="${xmlEscape(color)}" font_weight="bold" size="${safeSize * 1024}">${xmlEscape(text)}</span>`
  const opts = {
    text: markup,
    font: 'Noto Sans Bold',
    fontfile: resolvedFont,
    align,
    rgba: true,
    ...(maxWidth > 0 ? { width: Math.max(40, Math.round(maxWidth)) } : {}),
  }
  const buffer = await sharp({ text: opts }).toColourspace('srgb').png().toBuffer()
  const meta = await sharp(buffer).metadata()
  return {
    buffer,
    width: Number(meta.width || 0),
    height: Number(meta.height || safeSize),
  }
}

export async function createWhatsAppBadgePng(outputPath, spec = {}) {
  const { badgeWidth, badgeHeight, isShort } = computeContactBadgeLayout(spec)
  const radius = Math.round(badgeHeight / 2)
  const iconSize = Math.round(badgeHeight * 0.56)
  const iconX = Math.round(badgeHeight * 0.28)
  const iconY = Math.round((badgeHeight - iconSize) / 2)
  const textX = iconX + iconSize + Math.round(badgeHeight * 0.22)
  const fontSize = isShort ? 22 : 20
  const maxTextWidth = Math.max(80, badgeWidth - textX - 18)
  const backdropSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${badgeWidth}" height="${badgeHeight}" viewBox="0 0 ${badgeWidth} ${badgeHeight}">
  <rect x="0" y="0" width="${badgeWidth}" height="${badgeHeight}" rx="${radius}" ry="${radius}" fill="rgba(15,23,42,0.78)" stroke="rgba(255,255,255,0.32)" stroke-width="1.5"/>
  <g transform="translate(${iconX},${iconY}) scale(${(iconSize / 24).toFixed(3)})">
    <path fill="#25D366" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.85 9.85 0 0 0 12.04 2z"/>
    <path fill="#FFFFFF" d="M17.47 14.38c-.29-.15-1.72-.85-1.99-.94-.27-.1-.46-.15-.66.15-.19.29-.75.94-.92 1.14-.17.19-.34.22-.63.07-.29-.15-1.23-.45-2.34-1.45-.86-.77-1.45-1.72-1.62-2.01-.17-.29-.02-.45.13-.59.13-.13.29-.34.44-.51.15-.17.19-.29.29-.48.1-.19.05-.36-.02-.51-.07-.15-.66-1.59-.9-2.18-.24-.57-.48-.49-.66-.5h-.56c-.19 0-.51.07-.77.36-.27.29-1.02 1-1.02 2.43s1.04 2.82 1.19 3.01c.15.19 2.05 3.13 4.97 4.39.69.3 1.24.48 1.66.61.7.22 1.33.19 1.83.12.56-.08 1.72-.7 1.96-1.38.24-.68.24-1.26.17-1.38-.07-.12-.27-.19-.56-.34z"/>
  </g>
</svg>`
  const textPng = await renderBundledTextPng({
    text: WHATSAPP_CONTACT_DISPLAY,
    color: '#FFFFFF',
    fontSize,
    maxWidth: maxTextWidth,
    align: 'left',
  })
  const textTop = Math.max(0, Math.round((badgeHeight - textPng.height) / 2))
  await mkdir(path.dirname(outputPath), { recursive: true })
  await sharp(Buffer.from(backdropSvg))
    .composite([{ input: textPng.buffer, left: textX, top: textTop }])
    .png()
    .toFile(outputPath)
  return { outputPath, width: badgeWidth, height: badgeHeight, isShort }
}

export const PERMANENT_FOOTER_CALL = 'Call: +91 9336254564'
export const PERMANENT_FOOTER_WHATSAPP = 'WhatsApp: wa.me/9336254564'
export const PERMANENT_FOOTER_SITE = 'Visit / Order: aheadterra.com'

export function computeContactFooterLayout(spec = {}) {
  const width = Number(spec?.width || 1080)
  const height = Number(spec?.height || 1920)
  const isShort = height > width
  const footerHeight = isShort ? 104 : 58
  const footerWidth = width
  const x = 0
  const y = Math.max(0, height - footerHeight)
  // Compute minimum caption bottom clearance from ASS virtual 288px coordinate space
  const captionMarginV = isShort ? 52 : 28
  const captionBottomY = height - Math.round((captionMarginV / 288) * height)
  return { width, height, isShort, footerWidth, footerHeight, x, y, captionMarginV, captionBottomY }
}

export async function createContactFooterPng(outputPath, spec = {}) {
  const { footerWidth, footerHeight, isShort } = computeContactFooterLayout(spec)
  const backdropSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${footerWidth}" height="${footerHeight}" viewBox="0 0 ${footerWidth} ${footerHeight}">
  <rect x="0" y="0" width="${footerWidth}" height="${footerHeight}" fill="rgba(15,23,42,0.84)"/>
  <line x1="0" y1="0" x2="${footerWidth}" y2="0" stroke="rgba(255,255,255,0.26)" stroke-width="2"/>
</svg>`
  await mkdir(path.dirname(outputPath), { recursive: true })
  if (isShort) {
    const line1 = await renderBundledTextPng({
      text: `${PERMANENT_FOOTER_CALL}  |  ${PERMANENT_FOOTER_WHATSAPP}`,
      color: '#FFFFFF',
      fontSize: 22,
      maxWidth: footerWidth - 40,
      align: 'center',
    })
    const line2 = await renderBundledTextPng({
      text: PERMANENT_FOOTER_SITE,
      color: '#FDE68A',
      fontSize: 21,
      maxWidth: footerWidth - 40,
      align: 'center',
    })
    const totalH = line1.height + 10 + line2.height
    const top1 = Math.max(6, Math.round((footerHeight - totalH) / 2))
    const top2 = top1 + line1.height + 10
    await sharp(Buffer.from(backdropSvg))
      .composite([
        { input: line1.buffer, left: Math.max(0, Math.round((footerWidth - line1.width) / 2)), top: top1 },
        { input: line2.buffer, left: Math.max(0, Math.round((footerWidth - line2.width) / 2)), top: top2 },
      ])
      .png()
      .toFile(outputPath)
  } else {
    const line = await renderBundledTextPng({
      text: `${PERMANENT_FOOTER_CALL}  |  ${PERMANENT_FOOTER_WHATSAPP}  |  ${PERMANENT_FOOTER_SITE}`,
      color: '#FFFFFF',
      fontSize: 20,
      maxWidth: footerWidth - 60,
      align: 'center',
    })
    await sharp(Buffer.from(backdropSvg))
      .composite([
        { input: line.buffer, left: Math.max(0, Math.round((footerWidth - line.width) / 2)), top: Math.max(0, Math.round((footerHeight - line.height) / 2)) },
      ])
      .png()
      .toFile(outputPath)
  }
  return outputPath
}

export async function applyContactBrandingOverlay({
  inputPath,
  outputPath,
  spec,
  includeBadge = true,
  includeFooter = true,
}) {
  const layout = computeContactBadgeLayout(spec)
  const footerLayout = computeContactFooterLayout(spec)
  const directory = path.dirname(outputPath)
  const inputs = ['-y', '-i', inputPath]
  const filterSteps = []
  let currentLabel = '[0:v]'
  let nextInputIdx = 1

  if (includeFooter) {
    const footerPath = path.join(directory, `contact-footer-${footerLayout.isShort ? '9x16' : '16x9'}.png`)
    await createContactFooterPng(footerPath, spec)
    inputs.push('-i', footerPath)
    const outLabel = includeBadge ? '[vf]' : '[vout]'
    filterSteps.push(`${currentLabel}[${nextInputIdx}:v]overlay=${footerLayout.x}:${footerLayout.y}${outLabel}`)
    currentLabel = outLabel
    nextInputIdx += 1
  }

  if (includeBadge) {
    const badgePath = path.join(directory, `whatsapp-badge-${layout.isShort ? '9x16' : '16x9'}.png`)
    await createWhatsAppBadgePng(badgePath, spec)
    inputs.push('-i', badgePath)
    filterSteps.push(`${currentLabel}[${nextInputIdx}:v]overlay=${layout.x}:${layout.y}[vout]`)
    currentLabel = '[vout]'
  }

  if (!filterSteps.length) {
    return outputPath
  }

  const tempOutput = outputPath === inputPath
    ? path.join(directory, `branded-${Date.now()}-${path.basename(outputPath)}`)
    : outputPath
  await run(getFfmpegPath(), [
    ...inputs,
    '-filter_complex', filterSteps.join(';'),
    '-map', currentLabel,
    '-map', '0:a?',
    '-c:v', 'libx264',
    '-preset', 'ultrafast',
    '-crf', '23',
    '-c:a', 'copy',
    '-movflags', '+faststart',
    tempOutput,
  ])
  await probeMedia(tempOutput)
  if (tempOutput !== outputPath) {
    const data = await readFile(tempOutput)
    await writeFile(outputPath, data)
  }
  return outputPath
}

export function normalizeYouTubeUploadDescription(
  rawDescription,
  { short = false, maxChars = 5000 } = {},
) {
  let desc = String(rawDescription || '').replace(/\r\n/g, '\n').trim()
  const hasShortsTag = /(^|\s)#shorts\b/i.test(desc)
  const extraLines = []
  if (short) {
    if (!hasShortsTag) extraLines.push('#Shorts')
    extraLines.push('🔗 Visit our channel profile for clickable WhatsApp & website links.')
  }
  return appendPermanentContactDetails(desc, { maxChars, extraLines })
}

export function resolveUnifiedYouTubeMetadata({ job = {}, post = null } = {}) {
  const short = job.videoFormat === 'short'
  const includeContactBranding = job.showContactBranding === true
  const postTags = normalizeYouTubeUploadTags(post?.tags || [], { maxCount: 20, maxTotalChars: 500 })
  const jobTags = normalizeYouTubeUploadTags(job?.tags || [], { maxCount: 30, maxTotalChars: 500 })
  const hasPostTags = postTags.length > 0
  const postDesc = String(post?.youtubeDescription || '').trim()
  const jobDesc = String(job?.description || '').trim()
  const rawDescription = postDesc || jobDesc || String(post?.seo?.metaDescription || post?.excerpt || '').trim()
  const descriptionSource = postDesc
    ? 'blog-post-youtube-description'
    : jobDesc
      ? 'video-job-description'
      : 'blog-post-fallback'
  const tagsSource = hasPostTags ? 'blog-post-tags' : 'video-job-tags'
  const title = short && !String(job.title || '').includes('#Shorts')
    ? `${String(job.title || '').slice(0, 90)} #Shorts`
    : String(job.title || '').slice(0, 100)
  return {
    title,
    description: normalizeYouTubeUploadDescription(rawDescription, {
      short,
      includeContactBranding,
      maxChars: 5000,
    }),
    tags: hasPostTags ? postTags : jobTags,
    descriptionSource,
    tagsSource,
  }
}

export const ALLOWED_YOUTUBE_PRIVACY = ['public', 'unlisted', 'private']

export function normalizeYouTubePrivacyStatus(value, fallback = 'public') {
  const normalized = String(value || '').trim().toLowerCase()
  if (ALLOWED_YOUTUBE_PRIVACY.includes(normalized)) return normalized
  const safeFallback = String(fallback || 'public').trim().toLowerCase()
  return ALLOWED_YOUTUBE_PRIVACY.includes(safeFallback) ? safeFallback : 'public'
}

export function buildTimedHindiSrtFromJob(job = {}) {
  const scenes = Array.isArray(job?.scenes) ? job.scenes : []
  const cues = []
  let cursorMs = 0
  const maxChunkChars = 72
  for (const scene of scenes) {
    const raw = String(scene?.narration || '').replace(/\s+/g, ' ').trim()
    if (!raw) continue
    const durationSec = Number(scene?.audioDurationSec || 0) > 0
      ? Number(scene.audioDurationSec)
      : Math.max(1, Number(scene?.estimatedDuration || estimateNarrationDuration(raw)))
    const sceneDurationMs = Math.max(1000, Math.round(durationSec * 1000))
    const words = raw.split(/\s+/).filter(Boolean)
    const chunks = []
    let current = ''
    for (const word of words) {
      if (current && `${current} ${word}`.length > maxChunkChars) {
        chunks.push(current)
        current = word
      } else {
        current = current ? `${current} ${word}` : word
      }
    }
    if (current) chunks.push(current)
    const totalWeight = chunks.reduce((sum, item) => sum + Math.max(1, item.length), 0) || 1
    let consumedMs = 0
    for (let idx = 0; idx < chunks.length; idx += 1) {
      const chunk = chunks[idx]
      const isLast = idx === chunks.length - 1
      const partMs = isLast
        ? Math.max(400, sceneDurationMs - consumedMs)
        : Math.max(400, Math.round((Math.max(1, chunk.length) / totalWeight) * sceneDurationMs))
      cues.push({
        start: cursorMs + consumedMs,
        end: cursorMs + consumedMs + partMs,
        part: chunk,
      })
      consumedMs += partMs
    }
    cursorMs += sceneDurationMs
  }
  return cues.length ? buildSrt(cues) : ''
}

export function inferRequiresSyntheticMediaDisclosure(job = {}) {
  const mode = String(job?.videoMode || '').trim()
  if (mode === 'full-face-lipsync' || mode === 'hybrid-face-scenes') return true
  const scenes = Array.isArray(job?.scenes) ? job.scenes : []
  if (scenes.some((scene) => scene?.sceneMode === 'avatar-lipsync' || scene?.provider === 'sync-labs')) return true
  return false
}

export function youtubeMetadata(job, env = process.env) {
  const resolved = resolveUnifiedYouTubeMetadata({ job, post: job?.linkedPost || null })
  const envDefault = normalizeYouTubePrivacyStatus(env.YOUTUBE_DEFAULT_PRIVACY, 'public')
  const privacyStatus = normalizeYouTubePrivacyStatus(job?.youtubePrivacyStatus, envDefault)
  const madeForKids = typeof job?.youtubeMadeForKids === 'boolean' ? job.youtubeMadeForKids : false
  const alteredContent = typeof job?.youtubeAlteredContent === 'boolean'
    ? job.youtubeAlteredContent
    : inferRequiresSyntheticMediaDisclosure(job)
  return {
    title: resolved.title,
    description: resolved.description,
    tags: resolved.tags,
    privacyStatus,
    madeForKids,
    alteredContent,
    playlistId: String(job?.youtubePlaylistId || '').trim(),
  }
}

export function youtubeUploadConfig(env = process.env) {
  return {
    clientId: env.YOUTUBE_GOOGLE_CLIENT_ID || env.GOOGLE_CLIENT_ID,
    clientSecret: env.YOUTUBE_GOOGLE_CLIENT_SECRET || env.GOOGLE_CLIENT_SECRET,
    refreshToken: env.YOUTUBE_REFRESH_TOKEN || env.GOOGLE_REFRESH_TOKEN,
  }
}

export async function verifyUploadedYouTubePrivacy({ videoId, accessToken, fetchImpl = fetch }) {
  const response = await fetchImpl(
    `https://www.googleapis.com/youtube/v3/videos?part=status&id=${encodeURIComponent(videoId)}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  const data = await response.json().catch(() => ({}))
  const status = data?.items?.[0]?.status
  if (!response.ok || !status?.privacyStatus) {
    throw new Error(`Could not verify privacy status (HTTP ${response.status}).`)
  }
  return String(status.privacyStatus).toLowerCase()
}

export async function uploadYouTubeCaptions({
  videoId,
  srtContent,
  accessToken,
  language = 'hi',
  name = 'Hindi',
  fetchImpl = fetch,
}) {
  const cleanSrt = String(srtContent || '').trim()
  if (!cleanSrt) return { status: 'skipped', reason: 'empty_srt' }
  const boundary = `aheadterra_srt_${randomUUID().replace(/-/g, '')}`
  const snippetJson = JSON.stringify({
    snippet: {
      videoId: String(videoId),
      language: String(language || 'hi'),
      name: String(name || 'Hindi'),
      isDraft: false,
    },
  })
  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    snippetJson,
    `--${boundary}`,
    'Content-Type: application/x-subrip; charset=UTF-8',
    '',
    cleanSrt,
    `--${boundary}--`,
    '',
  ].join('\r\n')
  const response = await fetchImpl(
    'https://www.googleapis.com/upload/youtube/v3/captions?uploadType=multipart&part=snippet',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: Buffer.from(body, 'utf8'),
    },
  )
  if (!response.ok) {
    const errText = await response.text().catch(() => '')
    throw new Error(`YouTube captions upload failed (HTTP ${response.status})${errText ? `: ${errText.slice(0, 200)}` : '.'}`)
  }
  const result = await response.json().catch(() => ({}))
  return { status: 'uploaded', captionId: String(result?.id || ''), language }
}

export async function listYouTubePlaylists({ accessToken, fetchImpl = fetch }) {
  const response = await fetchImpl(
    'https://www.googleapis.com/youtube/v3/playlists?part=snippet,contentDetails&mine=true&maxResults=50',
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  if (!response.ok) {
    throw new Error(`Could not list YouTube playlists (HTTP ${response.status}).`)
  }
  const data = await response.json().catch(() => ({}))
  return (Array.isArray(data?.items) ? data.items : []).map((item) => ({
    id: String(item?.id || ''),
    title: String(item?.snippet?.title || ''),
    itemCount: Number(item?.contentDetails?.itemCount || 0),
  })).filter((item) => item.id && item.title)
}

export async function addVideoToYouTubePlaylist({ videoId, playlistId, accessToken, fetchImpl = fetch }) {
  const cleanPlaylistId = String(playlistId || '').trim()
  if (!cleanPlaylistId) return { status: 'skipped' }
  const response = await fetchImpl(
    'https://www.googleapis.com/youtube/v3/playlistItems?part=snippet',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: JSON.stringify({
        snippet: {
          playlistId: cleanPlaylistId,
          resourceId: {
            kind: 'youtube#video',
            videoId: String(videoId),
          },
        },
      }),
    },
  )
  if (!response.ok) {
    const errText = await response.text().catch(() => '')
    throw new Error(`YouTube playlist insert failed (HTTP ${response.status})${errText ? `: ${errText.slice(0, 200)}` : '.'}`)
  }
  const result = await response.json().catch(() => ({}))
  return { status: 'added', playlistItemId: String(result?.id || ''), playlistId: cleanPlaylistId }
}

async function completeYouTubeUpload({
  videoId,
  accessToken,
  thumbnailPath = '',
  metadata = {},
  subtitleContent = '',
  fetchImpl = fetch,
}) {
  const url = `https://youtu.be/${videoId}`
  const studioEditUrl = `https://studio.youtube.com/video/${videoId}/edit`
  let privacyStatusVerified = ''
  try {
    privacyStatusVerified = await verifyUploadedYouTubePrivacy({ videoId, accessToken, fetchImpl })
  } catch {
    privacyStatusVerified = ''
  }
  let captionStatus = 'skipped'
  let captionError = ''
  if (String(subtitleContent || '').trim()) {
    try {
      const cap = await uploadYouTubeCaptions({
        videoId,
        srtContent: subtitleContent,
        accessToken,
        language: 'hi',
        name: 'Hindi',
        fetchImpl,
      })
      captionStatus = cap.status
    } catch (error) {
      captionStatus = 'failed'
      captionError = String(error?.message || 'Caption upload failed.')
    }
  }
  let playlistStatus = 'skipped'
  let playlistError = ''
  if (metadata?.playlistId) {
    try {
      const pl = await addVideoToYouTubePlaylist({
        videoId,
        playlistId: metadata.playlistId,
        accessToken,
        fetchImpl,
      })
      playlistStatus = pl.status
    } catch (error) {
      playlistStatus = 'failed'
      playlistError = String(error?.message || 'Playlist insert failed.')
    }
  }
  if (!thumbnailPath) {
    return {
      videoId,
      url,
      studioEditUrl,
      thumbnailVerified: false,
      privacyStatusRequested: metadata?.privacyStatus || 'public',
      privacyStatusVerified,
      captionStatus,
      captionError,
      playlistStatus,
      playlistError,
    }
  }
  try {
    await uploadAndVerifyYouTubeThumbnail({
      videoId,
      thumbnailPath,
      accessToken,
      fetchImpl,
    })
    return {
      videoId,
      url,
      studioEditUrl,
      thumbnailVerified: true,
      privacyStatusRequested: metadata?.privacyStatus || 'public',
      privacyStatusVerified,
      captionStatus,
      captionError,
      playlistStatus,
      playlistError,
    }
  } catch (error) {
    throw Object.assign(new Error(`Video uploaded, but the custom thumbnail could not be completed: ${error.message}`), {
      code: 'youtube_thumbnail_failed',
      status: 502,
      videoId,
      url,
      studioEditUrl,
      privacyStatusRequested: metadata?.privacyStatus || 'public',
      privacyStatusVerified,
      captionStatus,
      captionError,
      playlistStatus,
      playlistError,
    })
  }
}

export async function uploadToYouTube(job, videoPath, env = process.env) {
  if (!job.approved || !job.outputKey || job.approvedOutputKey !== job.outputKey || job.youtubeVideoId) {
    throw Object.assign(new Error(job.youtubeVideoId ? 'Video was already uploaded.' : 'Approve the video before uploading.'), { code: 'upload_not_allowed' })
  }
  const { clientId, clientSecret, refreshToken } = youtubeUploadConfig(env)
  if (!clientId || !clientSecret || !refreshToken) {
    throw Object.assign(new Error('YouTube OAuth is not configured for uploads.'), { code: 'youtube_not_configured' })
  }
  const fetchImpl = typeof job.fetchImpl === 'function' ? job.fetchImpl : fetch
  let token = String(job.accessTokenOverride || '').trim()
  if (!token) {
    const auth = new google.auth.OAuth2(clientId, clientSecret)
    auth.setCredentials({ refresh_token: refreshToken })
    token = await auth.getAccessToken().then((result) => result.token).catch(() => '')
  }
  if (!token) throw Object.assign(new Error('YouTube OAuth token could not be refreshed.'), { code: 'youtube_not_configured' })
  const metadata = youtubeMetadata(job, env)
  const subtitleContent = String(job.subtitleContent || '').trim() || buildTimedHindiSrtFromJob(job)
  const bytes = (await stat(videoPath)).size
  const onSession = typeof job.onUploadSession === 'function' ? job.onUploadSession : async () => {}
  let uploadUri = job.uploadSessionUri
  if (!uploadUri) {
    const sessionResponse = await fetchImpl('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(bytes),
        'X-Upload-Content-Type': 'video/mp4',
      },
      body: JSON.stringify({
        snippet: {
          title: metadata.title,
          description: metadata.description,
          tags: metadata.tags,
          categoryId: '22',
          defaultLanguage: job.language || 'hi',
          defaultAudioLanguage: job.language || 'hi',
        },
        status: {
          privacyStatus: metadata.privacyStatus,
          selfDeclaredMadeForKids: metadata.madeForKids,
          containsSyntheticMedia: metadata.alteredContent,
        },
      }),
    })
    if (!sessionResponse.ok) throw Object.assign(new Error('YouTube upload session could not be created.'), { code: 'youtube_upload_failed' })
    uploadUri = sessionResponse.headers.get('location') || ''
    if (!uploadUri) throw Object.assign(new Error('YouTube did not return a resumable upload session.'), { code: 'youtube_upload_failed' })
    await onSession(uploadUri)
  }

  let offset = 0
  const statusResponse = await fetchImpl(uploadUri, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Length': '0',
      'Content-Range': `bytes */${bytes}`,
    },
  })
  if (statusResponse.ok) {
    const completed = await statusResponse.json().catch(() => ({}))
    const videoId = String(completed.id || '')
    if (videoId) {
      return completeYouTubeUpload({
        videoId,
        accessToken: token,
        thumbnailPath: String(job.thumbnailUploadPath || '').trim(),
        metadata,
        subtitleContent,
        fetchImpl,
      })
    }
  }
  if (statusResponse.status === 308) {
    const range = statusResponse.headers.get('range') || ''
    const match = range.match(/bytes=0-(\d+)/)
    if (match) offset = Number(match[1]) + 1
  }

  const file = await open(videoPath, 'r')
  let videoId = ''
  try {
    while (offset < bytes) {
      const length = Math.min(8 * 1024 * 1024, bytes - offset)
      const buffer = Buffer.allocUnsafe(length)
      await file.read(buffer, 0, length, offset)
      const uploadResponse = await fetchImpl(uploadUri, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Length': String(length),
          'Content-Range': `bytes ${offset}-${offset + length - 1}/${bytes}`,
          'Content-Type': 'video/mp4',
        },
        body: buffer,
      })
      if (uploadResponse.status === 308) {
        const range = uploadResponse.headers.get('range') || ''
        const match = range.match(/bytes=0-(\d+)/)
        offset = match ? Number(match[1]) + 1 : offset + length
        continue
      }
      if (!uploadResponse.ok) throw Object.assign(new Error('YouTube resumable upload failed.'), { code: 'youtube_upload_failed' })
      const completed = await uploadResponse.json().catch(() => ({}))
      videoId = String(completed.id || '')
      break
    }
  } finally {
    await file.close()
  }
  if (!videoId) throw Object.assign(new Error('YouTube did not return a video ID.'), { code: 'youtube_upload_failed' })
  return completeYouTubeUpload({
    videoId,
    accessToken: token,
    thumbnailPath: String(job.thumbnailUploadPath || '').trim(),
    metadata,
    subtitleContent,
    fetchImpl,
  })
}

const DEFAULT_YOUTUBE_PROCESSING_MAX_ATTEMPTS = 8
const DEFAULT_YOUTUBE_PROCESSING_POLL_INTERVAL_MS = 5000
const DEFAULT_YOUTUBE_PROCESSING_TIMEOUT_MS = 60_000
const DEFAULT_YOUTUBE_THUMBNAIL_VERIFY_ATTEMPTS = 3
const DEFAULT_YOUTUBE_THUMBNAIL_MAX_MAD = 18

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)))
}

async function fetchWithTimeout(fetchImpl, url, init = {}, timeoutMs = 15_000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), Math.max(1, timeoutMs))
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

export async function waitForYouTubeVideoProcessing({
  videoId,
  accessToken,
  fetchImpl = fetch,
  maxAttempts = DEFAULT_YOUTUBE_PROCESSING_MAX_ATTEMPTS,
  pollIntervalMs = DEFAULT_YOUTUBE_PROCESSING_POLL_INTERVAL_MS,
  timeoutMs = DEFAULT_YOUTUBE_PROCESSING_TIMEOUT_MS,
  sleepImpl = defaultSleep,
  nowImpl = Date.now,
}) {
  const startMs = nowImpl()
  const deadlineMs = startMs + Math.max(1, timeoutMs)
  let lastStatus = 'unknown'
  let lastHttpStatus = null
  const attemptsLimit = Math.max(1, Number(maxAttempts) || 1)

  for (let attempt = 1; attempt <= attemptsLimit; attempt += 1) {
    const remainingMs = deadlineMs - nowImpl()
    if (remainingMs <= 0) {
      throw Object.assign(
        new Error(`Timed out waiting for YouTube video processing to succeed (last status: ${lastStatus}, attempts: ${attempt - 1}).`),
        { code: 'youtube_processing_timeout', videoId, processingStatus: lastStatus, attempts: attempt - 1 },
      )
    }
    const perRequestTimeoutMs = Math.min(15_000, Math.max(1, remainingMs))
    let response
    try {
      response = await fetchWithTimeout(
        fetchImpl,
        `https://www.googleapis.com/youtube/v3/videos?part=processingDetails&id=${encodeURIComponent(videoId)}`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
        perRequestTimeoutMs,
      )
    } catch (error) {
      lastStatus = error?.name === 'AbortError' ? 'request_timeout' : 'network_error'
      if (attempt >= attemptsLimit || deadlineMs - nowImpl() <= 0) {
        throw Object.assign(
          new Error(`Timed out waiting for YouTube video processing details (last status: ${lastStatus}, attempts: ${attempt}).`),
          { code: 'youtube_processing_timeout', videoId, processingStatus: lastStatus, attempts: attempt },
        )
      }
      await sleepImpl(Math.min(pollIntervalMs, Math.max(0, deadlineMs - nowImpl())))
      continue
    }

    lastHttpStatus = response.status
    const json = await response.json().catch(() => ({}))
    const item = json?.items?.[0]
    const processingStatus = String(item?.processingDetails?.processingStatus || '').trim().toLowerCase()
    if (processingStatus) lastStatus = processingStatus

    if (response.ok && processingStatus === 'succeeded') {
      return { processingStatus: 'succeeded', attempts: attempt }
    }
    if (response.ok && (processingStatus === 'failed' || processingStatus === 'terminated')) {
      throw Object.assign(
        new Error(`YouTube video processing ended with status "${processingStatus}".`),
        { code: 'youtube_processing_failed', videoId, processingStatus, attempts: attempt },
      )
    }
    if (attempt < attemptsLimit && deadlineMs - nowImpl() > 0) {
      await sleepImpl(Math.min(pollIntervalMs, Math.max(0, deadlineMs - nowImpl())))
    }
  }

  throw Object.assign(
    new Error(`YouTube video processing did not reach "succeeded" within ${attemptsLimit} attempts (last status: ${lastStatus}${lastHttpStatus !== null ? `, HTTP ${lastHttpStatus}` : ''}).`),
    { code: 'youtube_processing_timeout', videoId, processingStatus: lastStatus, attempts: attemptsLimit },
  )
}

export function extractYouTubeThumbnailUrls(thumbnailsObj) {
  if (!thumbnailsObj || typeof thumbnailsObj !== 'object') return []
  const priority = ['maxres', 'standard', 'high', 'medium', 'default']
  const seen = new Set()
  const urls = []
  for (const key of priority) {
    const raw = String(thumbnailsObj?.[key]?.url || '').trim()
    if (raw && !seen.has(raw)) {
      seen.add(raw)
      urls.push(raw)
    }
  }
  for (const value of Object.values(thumbnailsObj)) {
    const raw = String(value?.url || '').trim()
    if (raw && !seen.has(raw)) {
      seen.add(raw)
      urls.push(raw)
    }
  }
  return urls
}

async function rawRgbMad(bufA, bufB, size = 100) {
  const [rawA, rawB] = await Promise.all([
    sharp(bufA).removeAlpha().resize(size, size, { fit: 'fill' }).raw().toBuffer(),
    sharp(bufB).removeAlpha().resize(size, size, { fit: 'fill' }).raw().toBuffer(),
  ])
  if (rawA.length !== rawB.length || rawA.length === 0) return Number.POSITIVE_INFINITY
  let diffSum = 0
  for (let i = 0; i < rawA.length; i += 1) {
    diffSum += Math.abs(rawA[i] - rawB[i])
  }
  return Number((diffSum / rawA.length).toFixed(2))
}

export async function compareThumbnailBuffers(approvedBuffer, returnedBuffer, { maxMad = DEFAULT_YOUTUBE_THUMBNAIL_MAX_MAD } = {}) {
  const size = 100
  const [approvedMeta, returnedMeta] = await Promise.all([
    sharp(approvedBuffer).metadata(),
    sharp(returnedBuffer).metadata(),
  ])
  const directMad = await rawRgbMad(approvedBuffer, returnedBuffer, size)
  let bestMad = directMad
  let bestMode = 'direct'

  const appW = Number(approvedMeta?.width || 0)
  const appH = Number(approvedMeta?.height || 0)
  const retW = Number(returnedMeta?.width || 0)
  const retH = Number(returnedMeta?.height || 0)
  if (appW > 0 && appH > 0 && retW > 0 && retH > 0) {
    const approvedRatio = appW / appH
    const returnedRatio = retW / retH
    if (approvedRatio < 0.8 && returnedRatio > approvedRatio * 1.2) {
      const cropWidth = Math.min(retW, Math.max(1, Math.round(retH * approvedRatio)))
      const left = Math.max(0, Math.round((retW - cropWidth) / 2))
      const centerStripBuffer = await sharp(returnedBuffer)
        .removeAlpha()
        .extract({ left, top: 0, width: cropWidth, height: retH })
        .toBuffer()
      const pillarboxMad = await rawRgbMad(approvedBuffer, centerStripBuffer, size)
      if (pillarboxMad < bestMad) {
        bestMad = pillarboxMad
        bestMode = 'pillarbox-center'
      }
    }
  }

  return { matched: bestMad <= maxMad, mad: bestMad, mode: bestMode }
}

export async function uploadAndVerifyYouTubeThumbnail({
  videoId,
  thumbnailPath,
  accessToken,
  fetchImpl = fetch,
  maxAttempts = DEFAULT_YOUTUBE_PROCESSING_MAX_ATTEMPTS,
  pollIntervalMs = DEFAULT_YOUTUBE_PROCESSING_POLL_INTERVAL_MS,
  timeoutMs = DEFAULT_YOUTUBE_PROCESSING_TIMEOUT_MS,
  maxVerifyAttempts = DEFAULT_YOUTUBE_THUMBNAIL_VERIFY_ATTEMPTS,
  maxMad = DEFAULT_YOUTUBE_THUMBNAIL_MAX_MAD,
  sleepImpl = defaultSleep,
  nowImpl = Date.now,
}) {
  // 1. Wait for authenticated videos.list?part=processingDetails to report processingStatus === "succeeded".
  const processing = await waitForYouTubeVideoProcessing({
    videoId,
    accessToken,
    fetchImpl,
    maxAttempts,
    pollIntervalMs,
    timeoutMs,
    sleepImpl,
    nowImpl,
  })

  // 2. Upload the already-approved primary thumbnail via thumbnails.set (never generate a new image).
  const thumbnailBuffer = await readFile(thumbnailPath)
  const thumbnailResponse = await fetchWithTimeout(
    fetchImpl,
    `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}&uploadType=media`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'image/jpeg',
      },
      body: thumbnailBuffer,
    },
    Math.min(30_000, Math.max(1, timeoutMs)),
  )
  if (!thumbnailResponse.ok) {
    throw Object.assign(new Error(`YouTube thumbnail upload returned HTTP ${thumbnailResponse.status}.`), {
      code: 'youtube_thumbnail_upload_failed',
      videoId,
      processingStatus: processing.processingStatus,
      httpStatus: thumbnailResponse.status,
    })
  }
  const setBody = await thumbnailResponse.json().catch(() => ({}))
  const setThumbnails = setBody?.items?.[0] && typeof setBody.items[0] === 'object'
    ? setBody.items[0]
    : null

  // 3. Verify using ONLY URLs returned by thumbnails.set and/or authenticated videos.list?part=snippet.
  //    Never call thumbnails.list and never construct/guess URLs like oar2.jpg.
  const verifyLimit = Math.max(1, Number(maxVerifyAttempts) || 1)
  const verifyDeadlineMs = nowImpl() + Math.max(1, timeoutMs)
  let lastThumbnails = setThumbnails
  let lastReturnedUrl = ''
  let lastMad = null
  let lastReason = 'no_returned_url'

  for (let verifyAttempt = 1; verifyAttempt <= verifyLimit; verifyAttempt += 1) {
    const candidateUrls = extractYouTubeThumbnailUrls(setThumbnails)
    let snippetThumbnails = null

    if (verifyAttempt > 1 || candidateUrls.length === 0) {
      const remainingMs = verifyDeadlineMs - nowImpl()
      if (remainingMs <= 0) {
        lastReason = 'verify_timeout'
        break
      }
      const snippetRes = await fetchWithTimeout(
        fetchImpl,
        `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${encodeURIComponent(videoId)}`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
        Math.min(15_000, Math.max(1, remainingMs)),
      ).catch(() => null)
      if (snippetRes?.ok) {
        const snippetJson = await snippetRes.json().catch(() => ({}))
        snippetThumbnails = snippetJson?.items?.[0]?.snippet?.thumbnails || null
        if (snippetThumbnails) {
          lastThumbnails = snippetThumbnails
        }
      }
    }

    const mergedUrls = [...new Set([
      ...candidateUrls,
      ...extractYouTubeThumbnailUrls(snippetThumbnails),
    ])]

    if (!mergedUrls.length) {
      lastReason = 'no_returned_url'
    } else {
      for (const candidateUrl of mergedUrls) {
        const remainingMs = verifyDeadlineMs - nowImpl()
        if (remainingMs <= 0) {
          lastReason = 'verify_timeout'
          break
        }
        lastReturnedUrl = candidateUrl
        const imgRes = await fetchWithTimeout(
          fetchImpl,
          candidateUrl,
          {},
          Math.min(15_000, Math.max(1, remainingMs)),
        ).catch(() => null)
        if (!imgRes?.ok) {
          lastReason = `image_fetch_http_${imgRes?.status || 'error'}`
          continue
        }
        const returnedBuffer = Buffer.from(await imgRes.arrayBuffer())
        let comparison
        try {
          comparison = await compareThumbnailBuffers(thumbnailBuffer, returnedBuffer, { maxMad })
        } catch {
          lastReason = 'image_decode_failed'
          continue
        }
        lastMad = comparison.mad
        if (comparison.matched) {
          return {
            videoId,
            processingStatus: processing.processingStatus,
            processingAttempts: processing.attempts,
            verifyAttempts: verifyAttempt,
            thumbnails: lastThumbnails || setThumbnails,
            returnedUrl: candidateUrl,
            mad: comparison.mad,
            matchMode: comparison.mode,
            verified: true,
          }
        }
        lastReason = 'pixel_mismatch'
      }
    }

    if (verifyAttempt < verifyLimit && verifyDeadlineMs - nowImpl() > 0) {
      await sleepImpl(Math.min(pollIntervalMs, Math.max(0, verifyDeadlineMs - nowImpl())))
    }
  }

  if (lastReason === 'no_returned_url') {
    throw Object.assign(
      new Error('YouTube thumbnail verification did not receive any thumbnail URL from thumbnails.set or videos.list?part=snippet.'),
      {
        code: 'youtube_thumbnail_missing_url',
        videoId,
        processingStatus: processing.processingStatus,
        verifyAttempts: verifyLimit,
      },
    )
  }
  throw Object.assign(
    new Error(
      lastReason === 'pixel_mismatch'
        ? `YouTube returned thumbnail did not match the approved primary thumbnail (MAD=${lastMad} > ${maxMad}, URL=${lastReturnedUrl}).`
        : `YouTube thumbnail verification could not confirm a match (${lastReason}${lastReturnedUrl ? `, URL=${lastReturnedUrl}` : ''}).`,
    ),
    {
      code: lastReason === 'pixel_mismatch' ? 'youtube_thumbnail_mismatch' : 'youtube_thumbnail_verify_failed',
      videoId,
      processingStatus: processing.processingStatus,
      returnedUrl: lastReturnedUrl,
      mad: lastMad,
      verifyAttempts: verifyLimit,
    },
  )
}

export async function withVideoWorkspace(work, prefix = 'aheadterra-video-') {
  const directory = await mkdtemp(path.join(tmpdir(), prefix))
  try {
    return await work(directory)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}
