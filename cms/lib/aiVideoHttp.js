import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { authenticateAheadTerraJwt, getAheadTerraToken } from './aheadterraAuth.js'
import { generateAiVideoPlan } from './aiBlog.js'
import {
  buildSrt,
  combineScenes,
  createThumbnail,
  downloadR2Object,
  downloadUrl,
  getFfmpegPath,
  renderAnimeScene,
  renderLipSyncScene,
  splitVideoScenes,
  synthesizeHindiAudio,
  uploadToYouTube,
  uploadVideoArtifact,
  validateVideoJobInput,
  videoSpec,
  withVideoWorkspace,
} from './aiVideo.js'

function textFromLexical(value) {
  const walk = (node) => {
    if (!node || typeof node !== 'object') return ''
    if (node.type === 'text') return String(node.text || '')
    return Array.isArray(node.children) ? node.children.map(walk).join(' ') : ''
  }
  return walk(value?.root || value).replace(/\s+/g, ' ').trim()
}

function publicJob(job) {
  const avatar = job.avatar && typeof job.avatar === 'object' ? job.avatar : null
  return {
    id: String(job.id),
    postId: String(job.post?.id || job.post || ''),
    title: job.title,
    videoFormat: job.videoFormat,
    videoMode: job.videoMode,
    durationSeconds: job.durationSeconds,
    avatarId: String(avatar?.id || job.avatar || ''),
    avatarKind: avatar?.siteKey === 'vlog' ? 'personal-avatar' : 'media-avatar',
    avatarLabel: avatar?.siteKey === 'vlog' ? 'My Personal Avatar' : String(avatar?.altText || avatar?.filename || ''),
    script: job.script || '',
    scenes: (job.scenes || []).map((scene) => ({ ...scene, id: undefined })),
    status: job.status,
    provider: job.provider || '',
    approved: job.approved === true,
    outputUrl: job.outputUrl || '',
    thumbnailUrl: job.thumbnailUrl || '',
    youtubeVideoId: job.youtubeVideoId || '',
    youtubeUrl: job.youtubeUrl || '',
    lastError: job.lastError || '',
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  }
}

function publicVlogSettings(settings) {
  const avatar = settings?.personalAvatar && typeof settings.personalAvatar === 'object'
    ? settings.personalAvatar
    : null
  const publicUrl = (filename) => {
    const safeFilename = String(filename || '').trim()
    if (!avatar?._objectKey || !safeFilename) return String(avatar?.url || '')
    return `https://media.aheadterra.com/aheadterra/media/public/${avatar._objectKey}/${safeFilename}`
  }
  return {
    personalAvatar: avatar ? {
      id: String(avatar.id),
      url: publicUrl(avatar.filename),
      thumbnailUrl: publicUrl(avatar.sizes?.thumbnail?.filename || avatar.filename),
      filename: String(avatar.filename || ''),
      altText: String(avatar.altText || 'My Personal Avatar'),
      mimeType: String(avatar.mimeType || ''),
    } : null,
  }
}

async function adminUser(request) {
  const token = getAheadTerraToken(request.headers)
  const auth = await authenticateAheadTerraJwt({
    token,
    apiUrl: process.env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com',
  })
  return auth.ok && auth.user?.role === 'useradmin' ? auth.user : null
}

function safePostBody(body) {
  return {
    postId: String(body?.postId || ''),
    ...validateVideoJobInput(body),
  }
}

async function getPost(payload, postId) {
  if (!/^[a-f0-9]{24}$/i.test(postId)) throw Object.assign(new Error('Invalid post.'), { code: 'invalid_post' })
  const post = await payload.findByID({ collection: 'posts', id: postId, depth: 1, overrideAccess: true })
  if (!post) throw Object.assign(new Error('Post not found.'), { code: 'post_not_found' })
  return post
}

async function avatarForJob(payload, job) {
  const avatarId = job.avatar?.id || job.avatar
  if (avatarId) return payload.findByID({ collection: 'public-media', id: avatarId, depth: 0, overrideAccess: true }).catch(() => null)
  const post = await getPost(payload, String(job.post?.id || job.post || ''))
  return post.author?.avatar?.url ? post.author.avatar : post.featuredImage
}

async function loadVlogSettings(payload, user) {
  const result = await payload.find({
    collection: 'ai-vlog-settings',
    depth: 1,
    limit: 1,
    where: { ownerId: { equals: String(user.id) } },
    overrideAccess: true,
  })
  return result.docs?.[0] || null
}

async function saveVlogPersonalAvatar(payload, user, avatarId) {
  let personalAvatar = null
  if (avatarId) {
    const avatar = await payload.findByID({
      collection: 'public-media',
      id: avatarId,
      depth: 0,
      overrideAccess: true,
    }).catch(() => null)
    const mimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
    if (!avatar || avatar.siteKey !== 'vlog' || String(avatar.uploadedById || '') !== String(user.id) || !mimeTypes.has(avatar.mimeType)) {
      throw Object.assign(new Error('Choose a JPG, PNG or WebP uploaded as My Personal Avatar.'), { code: 'invalid_personal_avatar' })
    }
    personalAvatar = avatar.id
  }
  const existing = await loadVlogSettings(payload, user)
  const data = {
    ownerId: String(user.id),
    ownerEmail: String(user.email),
    personalAvatar,
  }
  return existing
    ? payload.update({ collection: 'ai-vlog-settings', id: existing.id, data, depth: 1, overrideAccess: true })
    : payload.create({ collection: 'ai-vlog-settings', data, depth: 1, overrideAccess: true })
}

async function downloadAvatarMedia(avatar, outputPath) {
  const candidates = []
  const cmsOrigin = process.env.NEXT_PUBLIC_CMS_URL || 'https://cms.aheadterra.com'
  if (avatar?.filename) candidates.push(`${cmsOrigin.replace(/\/$/, '')}/api/public-media/file/${encodeURIComponent(avatar.filename)}`)
  if (avatar?.thumbnailURL) candidates.push(avatar.thumbnailURL)
  if (avatar?.sizes?.card?.url) candidates.push(avatar.sizes.card.url)
  if (avatar?.url) candidates.push(avatar.url)
  let lastError
  for (const url of [...new Set(candidates.filter(Boolean))]) {
    try {
      await downloadUrl(url, outputPath)
      return url
    } catch (error) {
      lastError = error
    }
  }
  if (process.env.R2_BUCKET && process.env.R2_ENDPOINT && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY) {
    const objectKey = avatar?._objectKey
      ? `aheadterra/media/public/${avatar._objectKey}/${avatar.filename}`
      : `aheadterra/media/public/${avatar.filename}`
    try {
      await downloadR2Object(objectKey, outputPath)
      return objectKey
    } catch (error) {
      lastError = error
    }
  }
  throw lastError || Object.assign(new Error('Avatar media could not be downloaded.'), { code: 'media_download_failed' })
}

async function processScene(payload, job, sceneIndex, environment = process.env) {
  if (!job.scenes?.[sceneIndex]) throw Object.assign(new Error('Scene not found.'), { code: 'scene_not_found' })
  const avatar = await avatarForJob(payload, job)
  if (!avatar?.url) throw Object.assign(new Error('Choose an approved PublicMedia avatar before generating a scene.'), { code: 'avatar_required' })
  const spec = videoSpec(job.videoFormat, job.durationSeconds)
  const scene = job.scenes[sceneIndex]
  const narration = String(scene.narration || '').trim()
  if (narration.length < 2) throw Object.assign(new Error('Scene narration is empty.'), { code: 'empty_scene' })
  return withVideoWorkspace(async (directory) => {
    const extension = avatar.mimeType === 'image/png' ? 'png' : 'jpg'
    const avatarPath = path.join(directory, `avatar.${extension}`)
    const audioPath = path.join(directory, `scene-${sceneIndex}.mp3`)
    const subtitlePath = path.join(directory, `scene-${sceneIndex}.srt`)
    const rawVideoPath = path.join(directory, `scene-${sceneIndex}-raw.mp4`)
    const outputPath = path.join(directory, `scene-${sceneIndex}.mp4`)
    await downloadAvatarMedia(avatar, avatarPath)
    const speech = await synthesizeHindiAudio(narration, audioPath)
    await writeFile(subtitlePath, buildSrt(speech.cues))
    const audioUpload = await uploadVideoArtifact(audioPath, 'audio/mpeg')
    const subtitleUpload = await uploadVideoArtifact(subtitlePath, 'application/x-subrip')
    let render
    let provider = 'anime-renderer'
    if (job.videoMode === 'full-face-lipsync') {
      render = await renderLipSyncScene({ avatarPath, audioPath, outputPath: rawVideoPath, env: environment })
      provider = 'sadtalker'
      const subtitleEscaped = subtitlePath.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\\\'")
      const scale = spec.videoFormat === 'short'
        ? `scale=${spec.width}:${spec.height}:force_original_aspect_ratio=increase,crop=${spec.width}:${spec.height},subtitles='${subtitleEscaped}'`
        : `scale=${spec.width}:${spec.height}:force_original_aspect_ratio=decrease,pad=${spec.width}:${spec.height}:(ow-iw)/2:(oh-ih)/2:color=0x0f172a,subtitles='${subtitleEscaped}'`
      const { spawn } = await import('node:child_process')
      const ffmpegPath = getFfmpegPath()
      await new Promise((resolve, reject) => {
        const child = spawn(ffmpegPath, ['-y', '-i', rawVideoPath, '-vf', scale, '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23', '-c:a', 'aac', '-shortest', '-movflags', '+faststart', outputPath], { stdio: ['ignore', 'ignore', 'pipe'] })
        let stderr = ''
        child.stderr.on('data', (chunk) => { stderr = (stderr + chunk.toString()).slice(-8000) })
        child.on('error', reject)
        child.on('close', (code) => code === 0 ? resolve() : reject(Object.assign(new Error('Lip-sync normalization failed.'), { code: 'render_failed', stderr })))
      })
      render = { path: outputPath }
    } else {
      render = await renderAnimeScene({ avatarPath, audioPath, srtPath: subtitlePath, outputPath, spec })
    }
    const videoUpload = await uploadVideoArtifact(outputPath, 'video/mp4')
    return {
      provider,
      audioKey: audioUpload.key,
      subtitleKey: subtitleUpload.key,
      videoKey: videoUpload.key,
      renderedAt: new Date().toISOString(),
      duration: render.bytes,
    }
  }, `aheadterra-video-scene-${sceneIndex}-`)
}

export async function handleAiVideoRequest(request, { getPayload, env = process.env }) {
  const user = await adminUser(request)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  const body = await request.json().catch(() => null)
  const payload = await getPayload()
  try {
    if (body?.action === 'vlog-settings') {
      const settings = await loadVlogSettings(payload, user)
      return Response.json({ ok: true, settings: publicVlogSettings(settings) })
    }
    if (body?.action === 'save-personal-avatar') {
      const avatarId = String(body?.avatarId || '').trim()
      if (avatarId && !/^[a-f0-9]{24}$/i.test(avatarId)) {
        return Response.json({ ok: false, reason: 'invalid_personal_avatar' }, { status: 400 })
      }
      const settings = await saveVlogPersonalAvatar(payload, user, avatarId)
      return Response.json({ ok: true, settings: publicVlogSettings(settings) })
    }

    if (body?.action === 'list') {
      const postId = String(body?.postId || '')
      const result = await payload.find({
        collection: 'ai-video-jobs',
        depth: 1,
        limit: 50,
        sort: '-updatedAt',
        where: postId ? { post: { equals: postId } } : undefined,
        overrideAccess: true,
      })
      return Response.json({ ok: true, jobs: result.docs.map(publicJob) })
    }

    const input = safePostBody(body)
    if (body.action === 'create') {
      const post = await getPost(payload, input.postId)
      const job = await payload.create({
        collection: 'ai-video-jobs',
        overrideAccess: true,
        data: {
          title: `${post.title} — ${input.videoFormat === 'short' ? 'Short' : 'Long'} video`,
          post: post.id,
          videoFormat: input.videoFormat,
          videoMode: input.videoMode,
          durationSeconds: input.durationSeconds,
          avatar: input.avatarId || post.author?.avatar?.id || post.author?.avatar || post.featuredImage?.id || post.featuredImage || undefined,
          language: 'hi',
          status: 'draft',
        },
      })
      return Response.json({ ok: true, job: publicJob(job) }, { status: 201 })
    }

    const jobId = String(body?.jobId || '')
    if (!/^[a-f0-9]{24}$/i.test(jobId)) return Response.json({ ok: false, reason: 'invalid_job' }, { status: 400 })
    let job = await payload.findByID({ collection: 'ai-video-jobs', id: jobId, depth: 1, overrideAccess: true })
    if (!job) return Response.json({ ok: false, reason: 'job_not_found' }, { status: 404 })

    if (body.action === 'script') {
      const post = await getPost(payload, String(job.post?.id || job.post))
      const article = `${post.title}\n\n${post.excerpt}\n\n${textFromLexical(post.content)}`
      const generated = await generateAiVideoPlan({
        article,
        videoFormat: job.videoFormat,
        durationSeconds: job.durationSeconds,
      }, { env })
      const spec = videoSpec(job.videoFormat, job.durationSeconds)
      const scenes = splitVideoScenes(generated.output.script, spec, generated.output.scenes.map((scene) => scene.heading))
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          title: generated.output.title,
          description: generated.output.description,
          tags: generated.output.tags.map((tag) => ({ tag })),
          thumbnailPrompt: generated.output.thumbnailPrompt,
          script: generated.output.script,
          scenes: scenes.map((scene, index) => ({
            ...scene,
            heading: generated.output.scenes[index]?.heading || scene.heading,
          })),
          status: 'script-ready',
          lastError: '',
        },
      })
      return Response.json({ ok: true, job: publicJob(job), generationId: generated.id, model: generated.model })
    }

    if (body.action === 'save-script') {
      const script = String(body?.script || '').trim().slice(0, 50000)
      const headings = Array.isArray(body?.scenes)
        ? body.scenes.map((scene) => String(scene.heading || '').slice(0, 180))
        : []
      if (script.length < 20) return Response.json({ ok: false, reason: 'script_invalid' }, { status: 400 })
      const scenes = splitVideoScenes(script, videoSpec(job.videoFormat, job.durationSeconds), headings)
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: { script, scenes, status: 'script-ready', lastError: '' },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'use-anime-fallback') {
      if (job.videoMode !== 'full-face-lipsync' || job.status !== 'lip-sync-failed') {
        return Response.json({ ok: false, reason: 'lip_sync_failure_required' }, { status: 409 })
      }
      const scenes = (job.scenes || []).map((scene) => ({
        ...scene,
        status: 'pending',
        provider: '',
        audioKey: '',
        subtitleKey: '',
        videoKey: '',
        error: '',
        renderedAt: null,
      }))
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          videoMode: 'intro-outro-anime',
          provider: '',
          scenes,
          outputKey: '',
          outputUrl: '',
          subtitleKey: '',
          thumbnailKey: '',
          thumbnailUrl: '',
          approved: false,
          approvedAt: null,
          status: 'script-ready',
          lastError: '',
        },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'render-scene') {
      const index = Number(body?.sceneIndex)
      if (!Number.isInteger(index) || index < 0 || index >= (job.scenes || []).length) {
        return Response.json({ ok: false, reason: 'invalid_scene' }, { status: 400 })
      }
      await payload.update({ collection: 'ai-video-jobs', id: job.id, overrideAccess: true, data: { status: 'rendering', lastError: '' } })
      try {
        const rendered = await processScene(payload, job, index, env)
        const scenes = [...job.scenes]
        scenes[index] = { ...scenes[index], ...rendered, status: 'rendered', error: '' }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: { scenes, provider: rendered.provider, status: scenes.every((scene) => scene.status === 'rendered') ? 'preview-ready' : 'rendering' },
        })
        return Response.json({ ok: true, job: publicJob(job) })
      } catch (error) {
        const scenes = [...job.scenes]
        scenes[index] = {
          ...scenes[index],
          status: job.videoMode === 'full-face-lipsync' ? 'lip-sync-failed' : 'failed',
          provider: job.videoMode === 'full-face-lipsync' ? 'sadtalker' : 'anime-renderer',
          error: `${error.code || 'render_failed'}: ${error.message}`,
        }
        job = await payload.update({
          collection: 'ai-video-jobs',
          id: job.id,
          overrideAccess: true,
          data: {
            scenes,
            provider: job.videoMode === 'full-face-lipsync' ? 'sadtalker' : 'anime-renderer',
            retryCount: Number(job.retryCount || 0) + 1,
            status: 'failed',
            lastError: `${error.code || 'render_failed'}: ${error.message}`,
          },
        })
        return Response.json({
          ok: false,
          reason: job.videoMode === 'full-face-lipsync' ? 'lip_sync_failed' : (error.code || 'render_failed'),
          message: `${error.code || 'render_failed'}: ${error.message}`,
          job: publicJob(job),
        }, { status: 502 })
      }
    }

    if (body.action === 'finalize') {
      if (!(job.scenes || []).length || job.scenes.some((scene) => scene.status !== 'rendered' || !scene.videoKey)) {
        return Response.json({ ok: false, reason: 'scenes_incomplete' }, { status: 409 })
      }
      const spec = videoSpec(job.videoFormat, job.durationSeconds)
      const finalized = await withVideoWorkspace(async (directory) => {
        const localScenes = []
        for (let index = 0; index < job.scenes.length; index += 1) {
          const local = path.join(directory, `scene-${index}.mp4`)
          await downloadR2Object(job.scenes[index].videoKey, local, env)
          localScenes.push(local)
        }
        const output = path.join(directory, 'video.mp4')
        await combineScenes(localScenes, output, spec)
        const subtitleRows = []
        let offset = 0
        for (const scene of job.scenes) {
          subtitleRows.push(...String(scene.narration || '').split(/(?<=[।!?])\s+/).filter(Boolean).map((part, sentenceIndex) => {
            const duration = Math.max(1800, Math.round(Number(scene.estimatedDuration || 15) * 1000 / Math.max(1, scene.narration.split(/(?<=[।!?])\s+/).filter(Boolean).length)))
            const start = offset + sentenceIndex * duration
            return { part, start, end: start + duration }
          }))
          offset += Number(scene.estimatedDuration || 15) * 1000
        }
        const subtitle = path.join(directory, 'captions.hi.srt')
        await writeFile(subtitle, buildSrt(subtitleRows))
        const uploadedVideo = await uploadVideoArtifact(output, 'video/mp4')
        const uploadedSubtitle = await uploadVideoArtifact(subtitle, 'application/x-subrip')
        const thumbnail = path.join(directory, 'thumbnail.jpg')
        await createThumbnail(output, thumbnail)
        const uploadedThumbnail = await uploadVideoArtifact(thumbnail, 'image/jpeg')
        return { uploadedVideo, uploadedSubtitle, uploadedThumbnail }
      })
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          outputKey: finalized.uploadedVideo.key,
          outputUrl: finalized.uploadedVideo.url,
          subtitleKey: finalized.uploadedSubtitle.key,
          thumbnailKey: finalized.uploadedThumbnail.key,
          thumbnailUrl: finalized.uploadedThumbnail.url,
          status: 'preview-ready',
          lastError: '',
        },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'approve') {
      if (job.status !== 'preview-ready' || !job.outputUrl) return Response.json({ ok: false, reason: 'preview_required' }, { status: 409 })
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: { approved: true, approvedAt: new Date().toISOString(), approvedById: String(user.id), status: 'approved' },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    if (body.action === 'upload') {
      if (job.youtubeVideoId) return Response.json({ ok: false, reason: 'already_uploaded' }, { status: 409 })
      if (!job.approved || !job.outputUrl) return Response.json({ ok: false, reason: 'approval_required' }, { status: 409 })
      await payload.update({ collection: 'ai-video-jobs', id: job.id, overrideAccess: true, data: { status: 'uploading' } })
      const uploaded = await withVideoWorkspace(async (directory) => {
        const file = path.join(directory, 'video.mp4')
        if (!job.outputKey) throw Object.assign(new Error('Final video object is unavailable.'), { code: 'media_download_failed' })
        await downloadR2Object(job.outputKey, file, env)
        return uploadToYouTube({
          ...job,
          onUploadSession: async (uploadSessionUri) => {
            await payload.update({
              collection: 'ai-video-jobs',
              id: job.id,
              overrideAccess: true,
              data: { uploadSessionUri },
            })
          },
        }, file, env)
      })
      job = await payload.update({
        collection: 'ai-video-jobs',
        id: job.id,
        overrideAccess: true,
        data: {
          status: 'published',
          youtubeVideoId: uploaded.videoId,
          youtubeUrl: uploaded.url,
          uploadedAt: new Date().toISOString(),
          lastError: '',
        },
      })
      return Response.json({ ok: true, job: publicJob(job) })
    }

    return Response.json({ ok: false, reason: 'invalid_action' }, { status: 400 })
  } catch (error) {
    return Response.json({
      ok: false,
      reason: error.code || 'video_job_failed',
      message: error.message,
    }, { status: error.code === 'youtube_not_configured' || error.code === 'r2_not_configured' || error.code === 'ffmpeg_unavailable' ? 503 : 400 })
  }
}
