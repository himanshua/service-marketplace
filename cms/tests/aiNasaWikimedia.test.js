import test from 'node:test'
import assert from 'node:assert/strict'
import {
  downloadNasaMediaAsset,
  isNasaMediaEnabled,
  isTrustedNasaUrl,
  normalizeTrustedNasaManifestUrl,
  resolveNasaAssetDownload,
  searchNasaMedia,
  validateNasaAssetRights,
} from '../lib/nasaMedia.js'
import {
  downloadWikimediaMedia,
  isTrustedWikimediaUrl,
  isWikimediaMediaEnabled,
  searchWikimediaMedia,
  validateWikimediaLicense,
} from '../lib/wikimediaMedia.js'
import { downloadAvatarMedia, handleAiVideoRequest, isPrivateR2Url, resolvePublicMediaR2Key } from '../lib/aiVideoHttp.js'
import { buildPixabaySearchQuery } from '../lib/pixabayMedia.js'
import { buildSceneVisualPrompt } from '../lib/cloudflareSceneImages.js'
import { beginMediaUploadReceipt, failMediaUploadReceipt } from '../lib/mediaCleanup.js'

const VALID_MP4 = Buffer.from([0x00, 0x00, 0x00, 0x18, ...Buffer.from('ftypisom'), 0x00, 0x00, 0x02, 0x00])
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

test('NASA and Wikimedia providers are disabled by default and validate HTTPS host allowlists', async () => {
  assert.equal(isNasaMediaEnabled({}), false)
  assert.equal(isWikimediaMediaEnabled({}), false)
  assert.equal(isTrustedNasaUrl('https://images-assets.nasa.gov/video/NHQ/file.mp4'), true)
  assert.equal(isTrustedNasaUrl('http://images-assets.nasa.gov/file.mp4'), false)
  assert.equal(isTrustedNasaUrl('https://evil.test/file.mp4'), false)
  assert.equal(isTrustedWikimediaUrl('https://upload.wikimedia.org/wikipedia/commons/a/a1/Sun.webm'), true)
  assert.equal(isTrustedWikimediaUrl('https://evil.test/Sun.webm'), false)

  await assert.rejects(() => searchNasaMedia({ query: 'mars', env: {} }), (e) => e?.code === 'nasa_disabled')
  await assert.rejects(() => searchWikimediaMedia({ query: 'temple', env: {} }), (e) => e?.code === 'wikimedia_disabled')
})

test('NASA rights validator rejects third-party copyright, people/publicity, branding, and ambiguous assets', () => {
  assert.equal(validateNasaAssetRights({ nasa_id: 'PIA1', title: 'Mars Red Planet', description: 'Orbital view of Mars.', center: 'JPL' }).ok, true)
  assert.equal(validateNasaAssetRights({ nasa_id: 'PIA2', title: 'Mars', description: '© Getty Images third party', center: 'JPL' }).reason, 'nasa_third_party_copyright_risk')
  assert.equal(validateNasaAssetRights({ nasa_id: 'PIA3', title: 'Astronaut portrait', description: 'Crew member in studio', center: 'JSC' }).reason, 'nasa_publicity_person_risk')
  assert.equal(validateNasaAssetRights({ nasa_id: 'PIA4', title: 'NASA Meatball Logo', description: 'Official agency insignia', center: 'HQ' }).reason, 'nasa_branding_restriction')
  assert.equal(validateNasaAssetRights({ nasa_id: 'PIA5', title: 'Building 42', description: 'Campus hallway view', center: 'HQ' }).reason, 'nasa_rights_ambiguous')
})

test('Wikimedia exact license allowlist accepts CC0/PD/CC BY and rejects CC BY-SA, NC, ND, and vague PD', () => {
  assert.equal(validateWikimediaLicense({ LicenseShortName: { value: 'CC0 1.0' } }).ok, true)
  assert.equal(validateWikimediaLicense({ LicenseShortName: { value: 'PDM 1.0' } }).ok, true)
  assert.equal(validateWikimediaLicense({ LicenseShortName: { value: 'PD-USGov-NASA' } }).ok, true)
  const ccBy = validateWikimediaLicense({
    LicenseShortName: { value: 'CC BY 4.0' },
    LicenseUrl: { value: 'https://creativecommons.org/licenses/by/4.0/' },
    Artist: { value: '<a href="//commons.wikimedia.org/wiki/User:Ravi">Ravi</a>' },
  })
  assert.equal(ccBy.ok, true)
  assert.equal(ccBy.author, 'Ravi')
  assert.match(ccBy.attributionText, /Ravi, CC BY 4\.0/)

  assert.equal(validateWikimediaLicense({ LicenseShortName: { value: 'Public domain' } }).ok, false)
  assert.equal(validateWikimediaLicense({ LicenseShortName: { value: 'CC BY-SA 4.0' }, LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0/' }, Artist: { value: 'A' } }).ok, false)
  assert.equal(validateWikimediaLicense({ LicenseShortName: { value: 'CC BY-NC 4.0' } }).ok, false)
  assert.equal(validateWikimediaLicense({ LicenseShortName: { value: 'CC BY-ND 4.0' } }).ok, false)
  assert.equal(validateWikimediaLicense({ LicenseShortName: { value: 'CC BY 4.0' }, LicenseUrl: { value: 'https://creativecommons.org/licenses/by/4.0/' } }).reason, 'wikimedia_artist_missing_for_cc_by')
})

test('NASA & Wikimedia search/download enforce 24h MongoDB cache, redirect/size guards, and preserve metadata after WebM->MP4', async () => {
  const lockDocs = new Map()
  let seq = 1
  const payload = {
    db: {
      collections: {
        'media-reconciliation-locks': {
          async findOneAndUpdate(filter, update, opts) {
            const existing = lockDocs.get(filter.lockKey)
            if (!existing && opts?.upsert) {
              const doc = { id: `l-${seq++}`, ...update.$set }
              lockDocs.set(filter.lockKey, doc)
              return doc
            }
            return existing || null
          },
          async deleteOne(filter) {
            lockDocs.delete(filter.lockKey)
            return { deletedCount: 1 }
          },
        },
      },
    },
    async find({ collection, where }) {
      if (collection === 'media-reconciliation-locks' && where?.lockKey?.equals) {
        const doc = lockDocs.get(where.lockKey.equals)
        return { docs: doc ? [doc] : [] }
      }
      return { docs: [] }
    },
    async create({ collection, data }) {
      if (lockDocs.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
      const doc = { id: `l-${seq++}`, ...data }
      lockDocs.set(data.lockKey, doc)
      return doc
    },
  }

  let nasaCalls = 0
  const nasaFetch = async () => {
    nasaCalls += 1
    return new Response(JSON.stringify({
      collection: {
        items: [
          { data: [{ nasa_id: 'PIA_BAD', title: 'Astronaut Crew', description: 'Portrait' }] },
          { data: [{ nasa_id: 'PIA_MARS', title: 'Mars Planet', description: 'Red planet orbit', center: 'JPL', media_type: 'video' }] },
        ],
      },
    }), { status: 200 })
  }
  const nasaEnv = { NASA_MEDIA_ENABLED: 'true' }
  const n1 = await searchNasaMedia({ query: 'mars planet', payload, env: nasaEnv, fetchImpl: nasaFetch })
  const n2 = await searchNasaMedia({ query: 'mars planet', payload, env: nasaEnv, fetchImpl: nasaFetch })
  assert.equal(nasaCalls, 1)
  assert.equal(n1.length, 1)
  assert.equal(n1[0].sourceExternalId, 'nasa:PIA_MARS')
  assert.equal(n2[0].sourceLicense, 'NASA Public Domain (No Endorsement)')

  await assert.rejects(
    () => downloadNasaMediaAsset({
      assetUrl: 'https://images-assets.nasa.gov/video/PIA_MARS/clip.mp4',
      fetchImpl: async () => new Response(null, { status: 302, headers: { location: 'https://evil.test/bad.mp4' } }),
    }),
    (e) => e?.code === 'untrusted_media_url',
  )

  let wikiCalls = 0
  const wikiFetch = async (u) => {
    if (String(u).includes('commons.wikimedia.org')) {
      wikiCalls += 1
      return new Response(JSON.stringify({
        query: {
          pages: {
            101: {
              pageid: 101,
              title: 'File:Temple.webm',
              imageinfo: [{
                url: 'https://upload.wikimedia.org/wikipedia/commons/a/Temple.webm',
                descriptionurl: 'https://commons.wikimedia.org/wiki/File:Temple.webm',
                mime: 'video/webm',
                size: 1000,
                width: 720,
                height: 1280,
                duration: 10,
                extmetadata: {
                  LicenseShortName: { value: 'CC BY 4.0' },
                  LicenseUrl: { value: 'https://creativecommons.org/licenses/by/4.0/' },
                  Artist: { value: '<b>Arjun</b>' },
                },
              }],
            },
            102: {
              pageid: 102,
              title: 'File:Rejected_SA.png',
              imageinfo: [{
                url: 'https://upload.wikimedia.org/wikipedia/commons/b/Sa.png',
                mime: 'image/png',
                size: 500,
                extmetadata: { LicenseShortName: { value: 'CC BY-SA 4.0' }, Artist: { value: 'X' } },
              }],
            },
          },
        },
      }), { status: 200 })
    }
    return new Response(Buffer.from('fake-webm-bytes'), { status: 200, headers: { 'content-length': '15' } })
  }
  const wikiEnv = { WIKIMEDIA_MEDIA_ENABLED: 'true' }
  const w1 = await searchWikimediaMedia({ query: 'indian temple', payload, env: wikiEnv, fetchImpl: wikiFetch })
  assert.equal(wikiCalls, 1)
  assert.equal(w1.length, 1)
  assert.equal(w1[0].sourceExternalId, 'wikimedia:page:101')

  const dl = await downloadWikimediaMedia({
    item: w1[0],
    fetchImpl: wikiFetch,
    transcodeToMp4Fn: async () => VALID_MP4,
  })
  assert.equal(dl.mimeType, 'video/mp4')
  assert.equal(dl.metadata.sourceAuthor, 'Arjun')
  assert.equal(dl.metadata.sourceLicense, 'CC BY 4.0')
  assert.equal(dl.metadata.sourceUrl, 'https://commons.wikimedia.org/wiki/File:Temple.webm')
  assert.equal(dl.metadata.licenseUrl, 'https://creativecommons.org/licenses/by/4.0/')

  const imgItem = { pageId: '202', url: 'https://upload.wikimedia.org/wikipedia/commons/c/Img.png', filePageUrl: 'https://commons.wikimedia.org/wiki/File:Img.png', mimeType: 'image/png', isVideo: false, sourceExternalId: 'wikimedia:page:202', sourceAuthor: 'Dev', sourceLicense: 'CC0 1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', attributionText: 'Dev (CC0 1.0)' }
  const imgDl = await downloadWikimediaMedia({ item: imgItem, fetchImpl: async () => new Response(TINY_PNG, { status: 200 }) })
  assert.equal(imgDl.mimeType, 'image/png')
})

test('generate-scene-images orchestrates Cached -> NASA -> Wikimedia -> Pixabay -> Cloudflare -> fallback, preserves scenes, blocks job.avatar in face-free mode, and hands off to render-scene + finalize', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'u1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
  const mediaDocs = [
    {
      id: 'media-existing-1',
      filename: 'existing-lotus.png',
      mimeType: 'image/png',
      url: 'https://media.aheadterra.com/existing-lotus.png',
      siteKey: 'blog-ai-scene',
      altText: 'Sacred Lotus',
    },
    {
      id: 'media-avatar-secret',
      filename: 'personal-avatar.jpg',
      mimeType: 'image/jpeg',
      url: 'https://media.aheadterra.com/personal-avatar.jpg',
      siteKey: 'vlog',
      altText: 'Personal Avatar',
    },
  ]
  const jobDoc = {
    id: '507f1f77bcf86cd799439099',
    post: { id: '507f1f77bcf86cd799439011', title: 'Aries 2027' },
    title: 'Aries 2027',
    description: 'Initial description',
    videoFormat: 'short',
    videoMode: 'face-free-scenes',
    durationSeconds: 60,
    status: 'script-ready',
    avatar: 'media-avatar-secret',
    avatarKind: 'personal-avatar',
    languageKind: 'hindi',
    burnSubtitles: true,
    scenes: [
      { order: 0, heading: 'Pre-filled Scene', narration: 'Already has visual.', estimatedDuration: 10, visualMedia: 'media-existing-1', status: 'pending' },
      { order: 1, heading: 'Mars Orbit', narration: 'Mangal grah ki sthiti.', estimatedDuration: 10, visualPrompt: 'Mars planet in space', status: 'pending' },
      { order: 2, heading: 'Ancient Temple', narration: 'Mandir darshan aur shanti.', estimatedDuration: 10, visualPrompt: 'Ancient Indian temple', status: 'pending' },
    ],
  }
  const locks = new Set()
  let nextMediaNum = 10
  const payload = {
    auth: async () => ({ user: { id: 'u1', email: 'admin@aheadterra.com', role: 'useradmin' } }),
    findByID: async ({ collection, id, depth = 0 }) => {
      if (collection === 'ai-video-jobs' && id === jobDoc.id) {
        return {
          ...jobDoc,
          scenes: jobDoc.scenes.map((s) => ({
            ...s,
            visualMedia: depth >= 1 && typeof s.visualMedia === 'string'
              ? (mediaDocs.find((m) => m.id === s.visualMedia) || s.visualMedia)
              : s.visualMedia,
          })),
        }
      }
      if (collection === 'public-media') return mediaDocs.find((m) => m.id === String(id)) || null
      if (collection === 'posts') return { id: '507f1f77bcf86cd799439011', title: 'Aries 2027', slug: 'aries-2027', status: 'published' }
      return null
    },
    find: async ({ collection, where }) => {
      if (collection === 'public-media') {
        if (where?.sourceExternalId?.equals) {
          return { docs: mediaDocs.filter((m) => m.sourceExternalId === where.sourceExternalId.equals) }
        }
        return { docs: mediaDocs.filter((m) => m.siteKey === 'blog-ai-scene') }
      }
      return { docs: [] }
    },
    create: async ({ collection, data, file }) => {
      if (collection === 'media-reconciliation-locks') {
        if (locks.has(data.lockKey)) {
          const err = new Error('E11000 duplicate key')
          err.code = 11000
          throw err
        }
        locks.add(data.lockKey)
        return { id: `lock-${data.lockKey}` }
      }
      if (collection === 'public-media') {
        nextMediaNum += 1
        const doc = {
          id: `media-gen-${nextMediaNum}`,
          filename: file?.name || `gen-${nextMediaNum}.png`,
          mimeType: file?.mimetype || 'image/png',
          url: `https://media.aheadterra.com/${file?.name || `gen-${nextMediaNum}.png`}`,
          ...data,
        }
        mediaDocs.push(doc)
        return doc
      }
      return { id: 'created-1', ...data }
    },
    delete: async ({ collection, id }) => {
      if (collection === 'media-reconciliation-locks') locks.delete(String(id).replace(/^lock-/, ''))
      return {}
    },
    update: async ({ collection, id, data }) => {
      if (collection === 'ai-video-jobs' && id === jobDoc.id) {
        Object.assign(jobDoc, data)
        return {
          ...jobDoc,
          scenes: (jobDoc.scenes || []).map((s) => ({
            ...s,
            visualMedia: typeof s.visualMedia === 'string'
              ? (mediaDocs.find((m) => m.id === s.visualMedia) || s.visualMedia)
              : s.visualMedia,
          })),
        }
      }
      return {}
    },
    db: {
      collections: {
        'ai-video-jobs': {
          findOneAndUpdate: async (_filter, update) => {
            Object.assign(jobDoc, update.$set || {})
            return { ...jobDoc }
          },
        },
      },
    },
  }

  const env = {
    NASA_MEDIA_ENABLED: 'true',
    WIKIMEDIA_MEDIA_ENABLED: 'true',
    PIXABAY_STOCK_ENABLED: 'false',
    CLOUDFLARE_SCENE_IMAGES_ENABLED: 'false',
  }

  const services = {
    headR2Object: async (key) => ({ key, contentLength: VALID_MP4.length }),
    fetchImpl: async () => new Response(null, { status: 200 }),
    searchNasaMedia: async ({ query }) => {
      if (/mars/i.test(query)) {
        return [{
          nasaId: 'PIA_MARS_99',
          title: 'Mars Orbit',
          mediaType: 'video',
          sourceExternalId: 'nasa:PIA_MARS_99',
          sourceUrl: 'https://images.nasa.gov/details/PIA_MARS_99',
          sourceAuthor: 'NASA/JPL',
          sourceLicense: 'NASA Public Domain (No Endorsement)',
          creditText: 'NASA/JPL (Public Domain)',
        }]
      }
      const err = new Error('NASA temporary outage')
      err.code = 'nasa_network_error'
      throw err
    },
    resolveNasaAssetDownload: async () => ({
      url: 'https://images-assets.nasa.gov/video/PIA_MARS_99/mars.mp4',
      mimeType: 'video/mp4',
    }),
    downloadNasaMediaAsset: async () => ({
      buffer: VALID_MP4,
      mimeType: 'video/mp4',
      filename: 'mars.mp4',
    }),
    searchWikimediaMedia: async () => ([{
      pageId: '777',
      title: 'File:Temple.png',
      url: 'https://upload.wikimedia.org/wikipedia/commons/7/Temple.png',
      filePageUrl: 'https://commons.wikimedia.org/wiki/File:Temple.png',
      mimeType: 'image/png',
      isVideo: false,
      sourceExternalId: 'wikimedia:page:777',
      sourceAuthor: 'Kiran',
      sourceLicense: 'CC BY 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      attributionText: 'Kiran (CC BY 4.0)',
    }]),
    downloadWikimediaMedia: async () => ({
      buffer: TINY_PNG,
      mimeType: 'image/png',
      filename: 'temple.png',
      metadata: {
        sourceAuthor: 'Kiran',
        sourceLicense: 'CC BY 4.0',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Temple.png',
        attributionText: 'Kiran (CC BY 4.0)',
      },
    }),
  }

  const req = new Request('https://cms.aheadterra.com/api/cms-auth/ai-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
    body: JSON.stringify({ action: 'generate-scene-images', jobId: jobDoc.id }),
  })
  const res = await handleAiVideoRequest(req, { getPayload: async () => payload, env, services })
  const data = await res.json()
  assert.equal(res.status, 200, JSON.stringify(data))
  assert.equal(data.ok, true)
  assert.equal(data.skippedCount, 1)
  assert.equal(data.generatedCount, 2)
  assert.equal(data.sourceCounts.nasa, 1)
  assert.equal(data.sourceCounts.wikimedia, 1)
  assert.equal(data.job.scenes[0].visualMediaId, 'media-existing-1')
  assert.equal(data.job.scenes[1].visualSourceProvider, 'nasa')
  assert.equal(data.job.scenes[1].visualSourceLicense, 'NASA Public Domain (No Endorsement)')
  assert.equal(data.job.scenes[2].visualSourceProvider, 'wikimedia')
  assert.equal(data.job.scenes[2].visualSourceAuthor, 'Kiran')
  assert.ok(jobDoc.description.includes('NASA/JPL (Public Domain)'))
  assert.ok(jobDoc.description.includes('Kiran (CC BY 4.0)'))

  let renderedVisualPath = ''
  let avatarDownloadCalled = false
  const renderServices = {
    ...services,
    synthesizeHindiAudio: async (_text, outPath) => {
      const fsMod = await import('node:fs/promises')
      await fsMod.writeFile(outPath, Buffer.from('ID3mockaudio'))
      return { cues: [{ part: 'Mangal', start: 0, end: 1500 }] }
    },
    downloadAvatarMedia: async (mediaObj, outPath) => {
      if (String(mediaObj?.id || mediaObj) === 'media-avatar-secret') avatarDownloadCalled = true
      const fsMod = await import('node:fs/promises')
      await fsMod.writeFile(outPath, mediaObj?.mimeType === 'video/mp4' ? VALID_MP4 : TINY_PNG)
    },
    renderFaceFreeScene: async ({ visualPath, outputPath }) => {
      renderedVisualPath = visualPath
      const fsMod = await import('node:fs/promises')
      await fsMod.writeFile(outputPath, VALID_MP4)
      return { bytes: VALID_MP4.length }
    },
    uploadVideoArtifact: async (filePath) => ({
      key: `ai-video/${filePath.split(/[\\/]/).pop()}`,
      url: `https://media.aheadterra.com/ai-video/${filePath.split(/[\\/]/).pop()}`,
    }),
  }

  // Verify job.avatar is NEVER used in face-free scenes even when visualMedia is missing
  jobDoc.scenes.push({
    order: 3,
    heading: 'Missing Visual Scene',
    narration: 'No visual.',
    estimatedDuration: 8,
    status: 'pending',
    scriptApproved: true,
    audioApproved: true,
    visualApproved: true,
  })
  const missingReq = new Request('https://cms.aheadterra.com/api/cms-auth/ai-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
    body: JSON.stringify({ action: 'render-scene', jobId: jobDoc.id, sceneIndex: 3 }),
  })
  const missingRes = await handleAiVideoRequest(missingReq, { getPayload: async () => payload, env, services: renderServices })
  assert.ok(missingRes.status >= 400)
  const missingData = await missingRes.json()
  assert.equal(missingData.reason, 'scene_visual_required')
  assert.equal(avatarDownloadCalled, false)

  // Verify render-scene handoff for populated face-free scene (never passing job.avatar)
  jobDoc.scenes.pop()
  jobDoc.scenes[1].scriptApproved = true
  jobDoc.scenes[1].audioApproved = true
  jobDoc.scenes[1].visualApproved = true
  const renderReq = new Request('https://cms.aheadterra.com/api/cms-auth/ai-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
    body: JSON.stringify({ action: 'render-scene', jobId: jobDoc.id, sceneIndex: 1 }),
  })
  const renderRes = await handleAiVideoRequest(renderReq, { getPayload: async () => payload, env, services: renderServices })
  assert.equal(renderRes.status, 200)
  const renderData = await renderRes.json()
  assert.equal(renderData.ok, true)
  assert.ok(renderedVisualPath.length > 0)
  assert.equal(avatarDownloadCalled, false)
  assert.equal(renderData.job.scenes[1].status, 'rendered')
  assert.ok(renderData.job.scenes[1].videoKey)
  assert.ok(renderData.job.scenes[1].audioKey)
  assert.ok(renderData.job.scenes[1].subtitleKey)
  } finally {
    global.fetch = originalFetch
  }
})

test('generate-scene-images handles provider failures without attaching an unrelated fallback image', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'u1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    const mediaDocs = [
      {
        id: 'media-verified-fallback',
        filename: 'verified-bg.png',
        mimeType: 'image/png',
        url: 'https://media.aheadterra.com/verified-bg.png',
        siteKey: 'blog-ai-scene',
        altText: 'Verified Cosmic Background',
      },
    ]
    const jobDoc = {
      id: '507f1f77bcf86cd799439088',
      post: { id: '507f1f77bcf86cd799439011', title: 'Fallback Test' },
      title: 'Fallback Test',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 60,
      status: 'script-ready',
      scenes: [
        { order: 0, heading: 'Hit2 Scene', narration: 'First scene.', estimatedDuration: 10, visualPrompt: 'nebula', status: 'pending' },
        { order: 1, heading: 'CF Fail Scene', narration: 'Second scene.', estimatedDuration: 10, visualPrompt: 'zodiac', status: 'pending' },
      ],
    }
    const locks = new Map()
    let cfReleased = false
    const payload = {
      findByID: async ({ collection, id, depth = 0 }) => {
        if (collection === 'ai-video-jobs' && id === jobDoc.id) {
          return {
            ...jobDoc,
            scenes: jobDoc.scenes.map((s) => ({
              ...s,
              visualMedia: depth >= 1 && typeof s.visualMedia === 'string'
                ? (mediaDocs.find((m) => m.id === s.visualMedia) || s.visualMedia)
                : s.visualMedia,
            })),
          }
        }
        if (collection === 'public-media') return mediaDocs.find((m) => m.id === String(id)) || null
        return null
      },
      find: async ({ collection, where }) => {
        if (collection === 'public-media') {
          if (where?.sourceExternalId?.equals) {
            return { docs: mediaDocs.filter((m) => m.sourceExternalId === where.sourceExternalId.equals) }
          }
          // Only match fallback query (query === ''), not initial scene queries
          if (!where?.or) return { docs: mediaDocs }
          return { docs: [] }
        }
        if (collection === 'media-reconciliation-locks') {
          const lockKey = where?.lockKey?.equals
          return {
            docs: [...locks.values()].filter((item) => !lockKey || item.lockKey === lockKey),
          }
        }
        return { docs: [] }
      },
      create: async ({ collection, data, file }) => {
        if (collection === 'media-reconciliation-locks') {
          if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
          const doc = { id: `lock-${data.lockKey}`, ...data }
          locks.set(data.lockKey, doc)
          return doc
        }
        if (collection === 'public-media') {
          const doc = {
            id: `media-px-${mediaDocs.length + 1}`,
            filename: file?.name || 'px.mp4',
            mimeType: file?.mimetype || 'video/mp4',
            url: `https://media.aheadterra.com/${file?.name || 'px.mp4'}`,
            ...data,
          }
          mediaDocs.push(doc)
          return doc
        }
        return { id: 'c1', ...data }
      },
      delete: async ({ collection, id }) => {
        if (collection === 'media-reconciliation-locks') {
          for (const [key, doc] of locks) {
            if (doc.id === id) locks.delete(key)
          }
        }
        return {}
      },
      update: async ({ collection, id, data }) => {
        if (collection === 'ai-video-jobs' && id === jobDoc.id) {
          Object.assign(jobDoc, data)
          return { ...jobDoc }
        }
        if (collection === 'media-reconciliation-locks') {
          const doc = [...locks.values()].find((item) => item.id === id)
          if (!doc) throw new Error(`Missing lock ${id}`)
          Object.assign(doc, data)
          return doc
        }
        return {}
      },
    }
    const env = {
      NASA_MEDIA_ENABLED: 'false',
      WIKIMEDIA_MEDIA_ENABLED: 'false',
      PIXABAY_STOCK_ENABLED: 'true',
      PIXABAY_API_KEY: 'px-key',
      CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
      CLOUDFLARE_AI_API_TOKEN: 'cf-tok',
      CLOUDFLARE_ACCOUNT_ID: 'cf-acc',
    }
    const services = {
      cloudflareIndexVerified: true,
      searchPixabayVideos: async ({ query }) => {
        if (/nebula/i.test(query)) {
          return [
            { id: 1, externalId: 'pixabay:video:1', url: 'https://cdn.pixabay.com/1.mp4', tags: 'bad', author: 'A' },
            { id: 2, externalId: 'pixabay:video:2', url: 'https://cdn.pixabay.com/2.mp4', tags: 'good', author: 'B' },
          ]
        }
        return [{ id: 3, externalId: 'pixabay:video:3', url: 'https://cdn.pixabay.com/3.mp4', tags: 'bad2', author: 'C' }]
      },
      downloadPixabayVideo: async ({ videoUrl }) => {
        if (videoUrl.includes('1.mp4') || videoUrl.includes('3.mp4')) {
          throw Object.assign(new Error('Pixabay download failed'), { code: 'pixabay_download_failed' })
        }
        return { buffer: VALID_MP4, mimeType: 'video/mp4', filename: '2.mp4' }
      },
      reserveCloudflareImageSlot: async () => ({
        release: async () => { cfReleased = true },
      }),
      generateCloudflareSceneImage: async () => {
        throw Object.assign(new Error('Cloudflare timeout'), { code: 'cloudflare_image_timeout' })
      },
    }
    const req = new Request('https://cms.aheadterra.com/api/cms-auth/ai-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
      body: JSON.stringify({ action: 'generate-scene-images', jobId: jobDoc.id }),
    })
    const res = await handleAiVideoRequest(req, { getPayload: async () => payload, env, services })
    assert.equal(res.status, 200, JSON.stringify(await res.clone().json()))
    const body = await res.json()
    assert.equal(body.ok, true)
    assert.equal(body.sourceCounts.pixabay, 1)
    assert.equal(cfReleased, false, 'uncertain timeout retains quota')
    assert.ok(body.sceneErrors.some((e) => e.sceneIndex === 1 && e.reason === 'cloudflare_image_timeout'))
    assert.equal(body.job.scenes[0].visualMediaId, 'media-px-2')
    assert.equal(body.job.scenes[1].visualMediaId, '')
  } finally {
    global.fetch = originalFetch
  }
})

test('Mars planet in space produces clean search query without AI prompt tokens, preserves Cloudflare prompt, and skips 24h negative caching', async () => {
  const searchQuery = buildPixabaySearchQuery({
    heading: 'Mars planet in space',
    narration: 'आज हम मंगल ग्रह की स्थिति जानेंगे।',
    existingPrompt: '',
  })
  assert.equal(searchQuery, 'Mars planet space')
  assert.ok(!/symbolic|representing|composition/i.test(searchQuery))

  const cfPrompt = buildSceneVisualPrompt({
    heading: 'Mars planet in space',
    narration: 'आज हम मंगल ग्रह की स्थिति जानेंगे।',
    videoFormat: 'short',
    existingPrompt: '',
  })
  assert.ok(cfPrompt.startsWith('Scene subject: Mars planet in space'))
  assert.match(cfPrompt, /Narration to depict:/)

  const cacheDocs = new Map()
  const payload = {
    find: async ({ where }) => {
      const k = where?.lockKey?.equals
      const doc = k ? cacheDocs.get(k) : null
      return { docs: doc ? [doc] : [] }
    },
    create: async ({ data }) => {
      if (data.lockKey?.includes('search-lock') && cacheDocs.has(data.lockKey)) {
        throw Object.assign(new Error('E11000'), { code: 11000 })
      }
      cacheDocs.set(data.lockKey, { id: data.lockKey, ...data })
      return { id: data.lockKey, ...data }
    },
    delete: async ({ id }) => {
      cacheDocs.delete(id)
      return {}
    },
    db: {
      collections: {
        'media-reconciliation-locks': {
          findOneAndUpdate: async ({ lockKey }, update) => {
            const doc = { id: lockKey, ...(update.$set || {}) }
            cacheDocs.set(lockKey, doc)
            return doc
          },
          deleteOne: async ({ lockKey }) => {
            cacheDocs.delete(lockKey)
            return {}
          },
        },
      },
    },
  }

  let nasaCalls = 0
  const nasaEmptyThenHitFetch = async () => {
    nasaCalls += 1
    if (nasaCalls === 1) {
      return new Response(JSON.stringify({ collection: { items: [] } }), { status: 200 })
    }
    return new Response(JSON.stringify({
      collection: {
        items: [{
          data: [{
            nasa_id: 'PIA_MARS_NEW',
            title: 'Mars Planet Surface',
            description: 'Mars orbit view',
            center: 'JPL',
            media_type: 'image',
          }],
        }],
      },
    }), { status: 200 })
  }
  const nasaEnv = { NASA_MEDIA_ENABLED: 'true' }
  const nEmpty = await searchNasaMedia({ query: searchQuery, payload, env: nasaEnv, fetchImpl: nasaEmptyThenHitFetch })
  assert.equal(nEmpty.length, 0)
  assert.equal(nasaCalls, 1)
  // Empty result must NOT be cached: second call hits fetchImpl again and gets positive result
  const nHit1 = await searchNasaMedia({ query: searchQuery, payload, env: nasaEnv, fetchImpl: nasaEmptyThenHitFetch })
  assert.equal(nHit1.length, 1)
  assert.equal(nasaCalls, 2)
  // Positive result MUST be cached: third call reuses cache
  const nHit2 = await searchNasaMedia({ query: searchQuery, payload, env: nasaEnv, fetchImpl: nasaEmptyThenHitFetch })
  assert.equal(nHit2.length, 1)
  assert.equal(nasaCalls, 2)

  let wikiCalls = 0
  const wikiEmptyThenHitFetch = async () => {
    wikiCalls += 1
    if (wikiCalls === 1) {
      return new Response(JSON.stringify({ query: {} }), { status: 200 })
    }
    return new Response(JSON.stringify({
      query: {
        pages: {
          909: {
            pageid: 909,
            title: 'File:Mars_2027.jpg',
            imageinfo: [{
              url: 'https://upload.wikimedia.org/wikipedia/commons/9/Mars.jpg',
              descriptionurl: 'https://commons.wikimedia.org/wiki/File:Mars_2027.jpg',
              mime: 'image/jpeg',
              size: 1000,
              width: 720,
              height: 1280,
              extmetadata: { LicenseShortName: { value: 'CC0 1.0' } },
            }],
          },
        },
      },
    }), { status: 200 })
  }
  const wikiEnv = { WIKIMEDIA_MEDIA_ENABLED: 'true' }
  const wEmpty = await searchWikimediaMedia({ query: searchQuery, payload, env: wikiEnv, fetchImpl: wikiEmptyThenHitFetch })
  assert.equal(wEmpty.length, 0)
  assert.equal(wikiCalls, 1)
  const wHit1 = await searchWikimediaMedia({ query: searchQuery, payload, env: wikiEnv, fetchImpl: wikiEmptyThenHitFetch })
  assert.equal(wHit1.length, 1)
  assert.equal(wikiCalls, 2)
  const wHit2 = await searchWikimediaMedia({ query: searchQuery, payload, env: wikiEnv, fetchImpl: wikiEmptyThenHitFetch })
  assert.equal(wHit2.length, 1)
  assert.equal(wikiCalls, 2)
})

test('generate-scene-images records sanitized NASA/Wikimedia diagnostics on search, download, and upload failures and continues candidate fallback', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'u1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    const jobDoc = {
      id: '507f1f77bcf86cd799439077',
      post: { id: '507f1f77bcf86cd799439011', title: 'Diag Test' },
      title: 'Diag Test',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 60,
      status: 'script-ready',
      scenes: [
        { order: 0, heading: 'Mars planet in space', narration: 'Mangal.', estimatedDuration: 10, status: 'pending' },
      ],
    }
    const locks = new Set()
    const payload = {
      findByID: async ({ collection, id }) => (collection === 'ai-video-jobs' && id === jobDoc.id ? { ...jobDoc, scenes: jobDoc.scenes.map((s) => ({ ...s })) } : null),
      find: async () => ({ docs: [] }),
      create: async ({ collection, data }) => {
        if (collection === 'media-reconciliation-locks') {
          if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
          locks.add(data.lockKey)
          return { id: `lock-${data.lockKey}` }
        }
        if (collection === 'public-media') {
          throw new Error('R2 upload failed with secret-token-xyz https://private.r2.test/key')
        }
        return { id: 'c1', ...data }
      },
      delete: async ({ collection, id }) => {
        if (collection === 'media-reconciliation-locks') locks.delete(String(id).replace(/^lock-/, ''))
        return {}
      },
      update: async ({ collection, id, data }) => {
        if (collection === 'ai-video-jobs' && id === jobDoc.id) Object.assign(jobDoc, data)
        return { ...jobDoc }
      },
    }
    const env = { NASA_MEDIA_ENABLED: 'true', WIKIMEDIA_MEDIA_ENABLED: 'true' }
    const services = {
      searchNasaMedia: async () => {
        throw Object.assign(new Error('NASA timed out at https://secret-url.test'), { code: 'nasa_timeout' })
      },
      searchWikimediaMedia: async () => ([
        { pageId: '1', title: 'File:BadDl.jpg', mimeType: 'image/jpeg', isVideo: false, sourceExternalId: 'wikimedia:page:1', sourceAuthor: 'A', sourceLicense: 'CC0 1.0', filePageUrl: 'https://commons.wikimedia.org/wiki/File:1' },
        { pageId: '2', title: 'File:BadUp.jpg', mimeType: 'image/jpeg', isVideo: false, sourceExternalId: 'wikimedia:page:2', sourceAuthor: 'B', sourceLicense: 'CC0 1.0', filePageUrl: 'https://commons.wikimedia.org/wiki/File:2' },
      ]),
      downloadWikimediaMedia: async ({ item }) => {
        if (item.pageId === '1') throw new Error('MIME type and file extension do not match.')
        return {
          buffer: TINY_PNG,
          mimeType: 'image/png',
          filename: 'good.png',
          metadata: { sourceExternalId: item.sourceExternalId, sourceUrl: item.filePageUrl, sourceAuthor: item.sourceAuthor, sourceLicense: item.sourceLicense, attributionText: 'B (CC0 1.0)' },
        }
      },
    }
    const res = await handleAiVideoRequest(new Request('https://cms.aheadterra.com/api/cms-auth/ai-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
      body: JSON.stringify({ action: 'generate-scene-images', jobId: jobDoc.id }),
    }), { getPayload: async () => payload, env, services })
    assert.equal(res.status, 503)
    const body = await res.json()
    assert.equal(body.sceneErrors.length, 1)
    const diag = body.sceneErrors[0].diagnostics
    assert.equal(diag.nasa.searchAttempted, true)
    assert.equal(diag.nasa.lastErrorCode, 'nasa_timeout')
    assert.equal(diag.wikimedia.searchAttempted, true)
    assert.equal(diag.wikimedia.acceptedHits, 2)
    assert.equal(diag.wikimedia.downloadFailures, 1)
    assert.equal(diag.wikimedia.uploadFailures, 1)
    assert.equal(diag.wikimedia.lastErrorCode, 'public_media_upload_failed')
    assert.ok(!JSON.stringify(diag).includes('secret-token-xyz'))
    assert.ok(!JSON.stringify(diag).includes('https://'))

    // Now test NASA hit-1 download failure -> continues to NASA hit-2 -> succeeds
    const payload2 = {
      ...payload,
      create: async ({ collection, data, file }) => {
        if (collection === 'media-reconciliation-locks') {
          if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
          locks.add(data.lockKey)
          return { id: `lock-${data.lockKey}` }
        }
        return { id: 'media-nasa-hit2', filename: file?.name, mimeType: file?.mimetype, url: 'https://media.aheadterra.com/mars2.jpg', ...data }
      },
    }
    const services2 = {
      headR2Object: async (key) => ({ key, contentLength: TINY_PNG.length }),
      fetchImpl: async () => new Response(null, { status: 200 }),
      searchNasaMedia: async () => ([
        { nasaId: 'MARS_BAD', title: 'Mars 1', mediaType: 'image', sourceExternalId: 'nasa:MARS_BAD', sourceUrl: 'https://images.nasa.gov/details/MARS_BAD', sourceAuthor: 'JPL', sourceLicense: 'NASA Public Domain (No Endorsement)', creditText: 'JPL' },
        { nasaId: 'MARS_OK', title: 'Mars 2', mediaType: 'image', sourceExternalId: 'nasa:MARS_OK', sourceUrl: 'https://images.nasa.gov/details/MARS_OK', sourceAuthor: 'JPL', sourceLicense: 'NASA Public Domain (No Endorsement)', creditText: 'JPL' },
      ]),
      resolveNasaAssetDownload: async ({ nasaId }) => ({ url: `https://images-assets.nasa.gov/image/${nasaId}/${nasaId}.jpg`, mimeType: 'image/jpeg' }),
      downloadNasaMediaAsset: async ({ assetUrl }) => {
        if (assetUrl.includes('MARS_BAD')) throw Object.assign(new Error('bad'), { code: 'nasa_download_failed' })
        return { buffer: TINY_PNG, mimeType: 'image/jpeg', filename: 'mars2.jpg' }
      },
    }
    const res2 = await handleAiVideoRequest(new Request('https://cms.aheadterra.com/api/cms-auth/ai-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
      body: JSON.stringify({ action: 'generate-scene-images', jobId: jobDoc.id }),
    }), { getPayload: async () => payload2, env, services: services2 })
    assert.equal(res2.status, 200)
    const body2 = await res2.json()
    assert.equal(body2.sourceCounts.nasa, 1)
    assert.equal(body2.job.scenes[0].visualMediaId, 'media-nasa-hit2')
  } finally {
    global.fetch = originalFetch
  }
})

test('NASA manifest normalization upgrades trusted HTTP->HTTPS, rejects untrusted/creds/ports, handles query strings and PNG', async () => {
  assert.equal(
    normalizeTrustedNasaManifestUrl('http://images-assets.nasa.gov/image/PIA1/PIA1~medium.jpg?token=abc'),
    'https://images-assets.nasa.gov/image/PIA1/PIA1~medium.jpg?token=abc',
  )
  assert.equal(normalizeTrustedNasaManifestUrl('http://evil.test/image/PIA1.jpg'), '')
  assert.equal(normalizeTrustedNasaManifestUrl('https://user:pass@images-assets.nasa.gov/image/PIA1.jpg'), '')
  assert.equal(normalizeTrustedNasaManifestUrl('https://images-assets.nasa.gov:8443/image/PIA1.jpg'), '')

  const resolvedJpg = await resolveNasaAssetDownload({
    nasaId: 'PIA1',
    mediaType: 'image',
    fetchImpl: async () => new Response(JSON.stringify({
      collection: {
        items: [
          { href: 'http://evil.test/image/bad.jpg' },
          { href: 'http://images-assets.nasa.gov/image/PIA1/PIA1~medium.jpg?sig=1' },
        ],
      },
    }), { status: 200 }),
  })
  assert.equal(resolvedJpg.url, 'https://images-assets.nasa.gov/image/PIA1/PIA1~medium.jpg?sig=1')
  assert.equal(resolvedJpg.mimeType, 'image/jpeg')

  const resolvedPng = await resolveNasaAssetDownload({
    nasaId: 'PIA2',
    mediaType: 'image',
    fetchImpl: async () => new Response(JSON.stringify({
      collection: { items: [{ href: 'http://images-assets.nasa.gov/image/PIA2/PIA2~orig.png' }] },
    }), { status: 200 }),
  })
  assert.equal(resolvedPng.url, 'https://images-assets.nasa.gov/image/PIA2/PIA2~orig.png')
  assert.equal(resolvedPng.mimeType, 'image/png')
})

test('Wikimedia normalizes CC-BY-4.0 & CC0 with LicenseUrl, uses gsrlimit=25, and tracks sanitized rejectionStats', async () => {
  assert.equal(validateWikimediaLicense({
    LicenseShortName: { value: 'CC-BY-4.0' },
    LicenseUrl: { value: 'https://creativecommons.org/licenses/by/4.0/' },
    Artist: { value: 'NASA/JPL' },
  }).ok, true)
  assert.equal(validateWikimediaLicense({
    LicenseShortName: { value: 'CC-BY-4.0' },
    LicenseUrl: { value: 'https://example.com/wrong' },
    Artist: { value: 'NASA/JPL' },
  }).reason, 'wikimedia_license_url_mismatch')
  assert.equal(validateWikimediaLicense({
    LicenseShortName: { value: 'CC0' },
    LicenseUrl: { value: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  }).ok, true)
  assert.equal(validateWikimediaLicense({
    LicenseShortName: { value: 'CC0' },
    LicenseUrl: { value: 'https://example.com/other' },
  }).reason, 'wikimedia_license_url_mismatch')
  assert.equal(validateWikimediaLicense({ LicenseShortName: { value: 'CC BY-SA 4.0' }, LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0/' }, Artist: { value: 'A' } }).ok, false)
  assert.equal(validateWikimediaLicense({ LicenseShortName: { value: 'CC BY-NC 4.0' } }).ok, false)
  assert.equal(validateWikimediaLicense({ LicenseShortName: { value: 'CC BY-ND 4.0' } }).ok, false)
  assert.equal(validateWikimediaLicense({ LicenseShortName: { value: 'Public domain' } }).ok, false)

  let seenLimit = ''
  const wikiRes = await searchWikimediaMedia({
    query: 'mars planet space',
    videoFormat: 'short',
    env: { WIKIMEDIA_MEDIA_ENABLED: 'true' },
    fetchImpl: async (u) => {
      seenLimit = new URL(u).searchParams.get('gsrlimit')
      return new Response(JSON.stringify({
        query: {
          pages: {
            1: { pageid: 1, title: 'File:Tiff.tif', imageinfo: [{ url: 'https://upload.wikimedia.org/wikipedia/commons/1/Tiff.tif', mime: 'image/tiff', size: 100 }] },
            2: { pageid: 2, title: 'File:Huge.jpg', imageinfo: [{ url: 'https://upload.wikimedia.org/wikipedia/commons/2/Huge.jpg', mime: 'image/jpeg', size: 999_999_999 }] },
            3: { pageid: 3, title: 'File:Sa.jpg', imageinfo: [{ url: 'https://upload.wikimedia.org/wikipedia/commons/3/Sa.jpg', mime: 'image/jpeg', size: 100, extmetadata: { LicenseShortName: { value: 'CC BY-SA 4.0' }, Artist: { value: 'X' } } }] },
            4: { pageid: 4, title: 'File:Ok.jpg', imageinfo: [{ url: 'https://upload.wikimedia.org/wikipedia/commons/4/Ok.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Ok.jpg', mime: 'image/jpeg', size: 100, width: 720, height: 1280, extmetadata: { LicenseShortName: { value: 'CC-BY-4.0' }, LicenseUrl: { value: 'https://creativecommons.org/licenses/by/4.0/' }, Artist: { value: 'Dev' } } }] },
          },
        },
      }), { status: 200 })
    },
  })
  assert.equal(seenLimit, '25')
  assert.equal(wikiRes.length, 1)
  assert.deepEqual(wikiRes.rejectionStats, { mimeRejected: 1, sizeRejected: 1, licenseRejected: 1 })
})

test('strict CC LicenseUrl checks reject spoofing/creds/HTTP, NASA download handles PNG, and rejectionStats propagate safely', async () => {
  for (const badUrl of [
    'http://creativecommons.org/publicdomain/zero/1.0/',
    'https://user:pass@creativecommons.org/publicdomain/zero/1.0/',
    'https://creativecommons.org.evil.test/publicdomain/zero/1.0/',
    'https://evil.test/?ref=creativecommons.org/publicdomain/zero/1.0/',
  ]) {
    assert.equal(validateWikimediaLicense({
      LicenseShortName: { value: 'CC0' },
      LicenseUrl: { value: badUrl },
    }).reason, 'wikimedia_license_url_mismatch')
  }
  for (const badByUrl of [
    'http://creativecommons.org/licenses/by/4.0/',
    'https://user:pass@creativecommons.org/licenses/by/4.0/',
    'https://creativecommons.org.evil.test/licenses/by/4.0/',
    'https://evil.test/?ref=creativecommons.org/licenses/by/4.0/',
    'https://creativecommons.org/licenses/by/4.00/',
  ]) {
    assert.equal(validateWikimediaLicense({
      LicenseShortName: { value: 'CC-BY-4.0' },
      LicenseUrl: { value: badByUrl },
      Artist: { value: 'NASA/JPL' },
    }).reason, 'wikimedia_license_url_mismatch')
  }

  const pngDl = await downloadNasaMediaAsset({
    assetUrl: 'https://images-assets.nasa.gov/image/PIA2/PIA2~orig.png',
    mimeType: 'image/png',
    fetchImpl: async () => new Response(TINY_PNG, { status: 200 }),
  })
  assert.equal(pngDl.mimeType, 'image/png')
  assert.ok(pngDl.filename.endsWith('.png'))

  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'u1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    const jobDoc = {
      id: '507f1f77bcf86cd799439055',
      post: { id: '507f1f77bcf86cd799439011', title: 'Stats Test' },
      title: 'Stats Test',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 60,
      status: 'script-ready',
      scenes: [{ order: 0, heading: 'Mars', narration: 'Mars.', estimatedDuration: 10, status: 'pending' }],
    }
    const payload = {
      findByID: async ({ collection, id }) => (collection === 'ai-video-jobs' && id === jobDoc.id ? { ...jobDoc, scenes: jobDoc.scenes.map((s) => ({ ...s })) } : null),
      find: async () => ({ docs: [] }),
      create: async ({ data }) => ({ id: data.lockKey, ...data }),
      delete: async () => ({}),
    }
    const malformedHits = []
    Object.defineProperty(malformedHits, 'rejectionStats', {
      value: { mimeRejected: -3, sizeRejected: 'bad', licenseRejected: 4 },
      enumerable: false,
    })
    const res = await handleAiVideoRequest(new Request('https://cms.aheadterra.com/api/cms-auth/ai-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
      body: JSON.stringify({ action: 'generate-scene-images', jobId: jobDoc.id }),
    }), {
      getPayload: async () => payload,
      env: { NASA_MEDIA_ENABLED: 'false', WIKIMEDIA_MEDIA_ENABLED: 'true' },
      services: { searchWikimediaMedia: async () => malformedHits },
    })
    assert.equal(res.status, 503)
    const body = await res.json()
    assert.deepEqual(body.sceneErrors[0].diagnostics.wikimedia.rejectionStats, {
      mimeRejected: 0,
      sizeRejected: 0,
      licenseRejected: 4,
    })
  } finally {
    global.fetch = originalFetch
  }
})

test('beginMediaUploadReceipt requires authenticated uploader identity and failMediaUploadReceipt marks failed', async () => {
  const createdReceipts = []
  const updatedReceipts = []
  const payload = {
    create: async ({ collection, data }) => {
      assert.equal(collection, 'media-upload-receipts')
      const doc = { id: 'r-1', ...data }
      createdReceipts.push(doc)
      return doc
    },
    find: async () => ({ docs: createdReceipts }),
    update: async ({ id, data }) => {
      updatedReceipts.push({ id, data })
      return { id, ...data }
    },
  }

  await assert.rejects(
    () => beginMediaUploadReceipt({
      payload,
      req: { file: { name: 'mars.jpg' } },
      data: {},
      collectionSlug: 'public-media',
    }),
    (err) => err?.code === 'uploader_identity_required' && err?.status === 403,
  )
  assert.equal(createdReceipts.length, 0)

  const req = {
    user: { id: 'admin-99', email: 'admin@aheadterra.com' },
    file: { name: 'mars.jpg' },
  }
  const uploadId = await beginMediaUploadReceipt({ payload, req, data: {}, collectionSlug: 'public-media' })
  assert.ok(uploadId)
  assert.equal(createdReceipts[0].uploadedById, 'admin-99')
  assert.equal(createdReceipts[0].uploadedByEmail, 'admin@aheadterra.com')

  await failMediaUploadReceipt({ payload, req })
  assert.equal(updatedReceipts[0].data.status, 'failed')
})

test('Real Payload PublicMedia + MediaUploadReceipts integration creates receipt with uploader identity, rejects missing identity, and preserves direct upload', { timeout: 60_000 }, async () => {
  const { mkdtemp, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const path = await import('node:path')
  const sharp = (await import('sharp')).default
  const { MongoMemoryServer } = await import('mongodb-memory-server')
  const { mongooseAdapter } = await import('@payloadcms/db-mongodb')
  const { buildConfig, getPayload } = await import('payload')
  const { PublicMedia } = await import('../collections/PublicMedia.ts')
  const { MediaUploadReceipts } = await import('../collections/MediaUploadReceipts.ts')

  const tmpDir = await mkdtemp(path.join(tmpdir(), 'aheadterra-pm-int-'))
  const mongod = await MongoMemoryServer.create()
  const prevR2Bucket = process.env.R2_BUCKET
  delete process.env.R2_BUCKET

  let payload = null
  try {
    const TestPublicMedia = {
      ...PublicMedia,
      upload: {
        ...(typeof PublicMedia.upload === 'object' ? PublicMedia.upload : {}),
        staticDir: tmpDir,
      },
    }
    const config = buildConfig({
      secret: 'test-secret-0123456789abcdef',
      collections: [TestPublicMedia, MediaUploadReceipts],
      db: mongooseAdapter({ url: mongod.getUri() }),
      sharp,
    })
    payload = await getPayload({ config })

    // 1. Missing identity must fail cleanly without creating receipt
    await assert.rejects(
      () => payload.create({
        collection: 'public-media',
        overrideAccess: true,
        data: { altText: 'Missing Identity', siteKey: 'blog-ai-scene' },
        file: { data: TINY_PNG, mimetype: 'image/png', name: 'noid.png', size: TINY_PNG.length },
      }),
      (err) => err?.code === 'uploader_identity_required' || /uploader identity/i.test(String(err?.message || '')),
    )

    // 2. Server-side upload with authenticated user creates PublicMedia + confirmed MediaUploadReceipt
    const created = await payload.create({
      collection: 'public-media',
      user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
      overrideAccess: true,
      data: {
        altText: 'Mars Orbit PNG',
        siteKey: 'blog-ai-scene',
        sourceProvider: 'nasa',
        sourceExternalId: 'nasa:PIA_INT_1',
        uploadedById: 'admin-1',
        uploadedByEmail: 'admin@aheadterra.com',
      },
      file: { data: TINY_PNG, mimetype: 'image/png', name: 'mars-int.png', size: TINY_PNG.length },
    })
    assert.ok(created.id)
    const receipts = await payload.find({ collection: 'media-upload-receipts', overrideAccess: true })
    assert.equal(receipts.docs.length, 1)
    assert.equal(receipts.docs[0].status, 'confirmed')
    assert.equal(receipts.docs[0].documentId, String(created.id))
    assert.ok(receipts.docs[0].confirmedAt)
    assert.equal(receipts.docs[0].uploadedById, 'admin-1')
    assert.equal(receipts.docs[0].uploadedByEmail, 'admin@aheadterra.com')

    // 3. Direct upload path (skipCloudStorage: true, no req.file) still succeeds without beginMediaUploadReceipt
    const direct = await payload.create({
      collection: 'public-media',
      context: { skipCloudStorage: true },
      overrideAccess: true,
      data: {
        altText: 'Direct Upload',
        siteKey: 'aheadterra',
        uploadedById: 'admin-1',
        uploadedByEmail: 'admin@aheadterra.com',
        filename: 'direct.png',
        mimeType: 'image/png',
        filesize: TINY_PNG.length,
      },
    })
    assert.ok(direct.id)
  } finally {
    if (prevR2Bucket !== undefined) process.env.R2_BUCKET = prevR2Bucket
    await payload?.db?.destroy?.().catch(() => {})
    await mongod.stop()
    await rm(tmpDir, { recursive: true, force: true })
  }
})

test('generate-scene-images falls back to direct R2 PublicMedia upload with skipCloudStorage when file upload fails', async () => {
  const originalFetch = global.fetch
  const createdMediaDocs = []
  let r2FallbackCalls = 0
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-r2', email: 'admin@aheadterra.com', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const jobDoc = {
      id: '507f1f77bcf86cd799439044',
      post: '507f1f77bcf86cd799439043',
      ownerId: 'admin-r2',
      title: 'Aries 2027',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      status: 'script-ready',
      scenes: [{
        order: 1,
        heading: 'Scene 2',
        narration: 'गुरु ग्रह और परिवार।',
        visualPrompt: 'Jupiter planet in space',
        estimatedDuration: 27,
        status: 'pending',
      }],
    }

    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs' && id === jobDoc.id) return { ...jobDoc }
        if (collection === 'posts') return { id: jobDoc.post, title: 'Aries 2027', slug: 'aries-2027' }
        return null
      },
      async find({ collection }) {
        if (collection === 'public-media') return { docs: [] }
        return { docs: [] }
      },
      async create({ collection, data, file, context }) {
        if (collection === 'public-media') {
          if (file) {
            throw new Error('Sharp imageSizes resize failed')
          }
          assert.equal(context?.skipCloudStorage, true)
          const doc = { id: '507f1f77bcf86cd799439045', ...data }
          createdMediaDocs.push(doc)
          return doc
        }
        return { id: 'lock-1', ...data }
      },
      async update({ collection, data }) {
        if (collection === 'ai-video-jobs') {
          Object.assign(jobDoc, data)
          return { ...jobDoc }
        }
        return data
      },
      async delete() {},
    }

    const req = new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'generate-scene-images', jobId: jobDoc.id }),
    })

    const res = await handleAiVideoRequest(req, {
      getPayload: async () => payload,
      env: { PAYLOAD_SECRET: 'test-secret', NASA_MEDIA_ENABLED: 'true', WIKIMEDIA_MEDIA_ENABLED: 'false' },
      services: {
        headR2Object: async (key) => ({ key, contentLength: 4 }),
        fetchImpl: async () => new Response(null, { status: 200 }),
        searchNasaMedia: async () => ([{
          nasaId: 'PIA_JUP_1',
          title: 'Jupiter Portrait',
          mediaType: 'image',
          sourceExternalId: 'nasa:PIA_JUP_1',
          sourceUrl: 'https://images.nasa.gov/details/PIA_JUP_1',
          sourceAuthor: 'NASA/JPL',
          sourceLicense: 'Public Domain (NASA)',
          creditText: 'NASA/JPL',
        }]),
        resolveNasaAssetDownload: async () => ({ url: 'https://images-assets.nasa.gov/image/PIA_JUP_1/PIA_JUP_1~medium.jpg', mimeType: 'image/jpeg' }),
        downloadNasaMediaAsset: async () => ({ buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0]), mimeType: 'image/jpeg', filename: 'PIA_JUP_1.jpg' }),
        uploadPublicMediaR2Object: async ({ buffer, filename, contentType }) => {
          r2FallbackCalls += 1
          assert.equal(contentType, 'image/jpeg')
          assert.ok(buffer.length > 0)
          return {
            filename: 'PIA_JUP_1-abc12345.jpg',
            key: 'aheadterra/media/public/PIA_JUP_1-abc12345.jpg',
            url: 'https://media.aheadterra.com/aheadterra/media/public/PIA_JUP_1-abc12345.jpg',
          }
        },
      },
    })

    const body = await res.json()
    assert.equal(res.status, 200, JSON.stringify(body))
    assert.equal(r2FallbackCalls, 1)
    assert.equal(createdMediaDocs.length, 1)
    assert.equal(createdMediaDocs[0].url, 'https://media.aheadterra.com/aheadterra/media/public/PIA_JUP_1-abc12345.jpg')
    assert.equal(createdMediaDocs[0].sourceProvider, 'nasa')
    assert.equal(createdMediaDocs[0].sourceLicense, 'Public Domain (NASA)')
    assert.equal(createdMediaDocs[0].sourceUrl, 'https://images.nasa.gov/details/PIA_JUP_1')
    assert.equal(jobDoc.scenes[0].visualMedia, '507f1f77bcf86cd799439045')
  } finally {
    global.fetch = originalFetch
  }
})

test('downloadAvatarMedia resolves both Aries PublicMedia R2 keys, uses authenticated R2 GetObject, and never fetches private r2.cloudflarestorage.com URLs', async () => {
  const { mkdtemp, readFile, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const path = await import('node:path')
  const tmpDir = await mkdtemp(path.join(tmpdir(), 'aries-r2-dl-'))
  try {
    assert.equal(isPrivateR2Url('https://b1d0aa9b3c81917a0f74af68f1e38fe2.r2.cloudflarestorage.com/aheadterra-media/x.jpg'), true)
    assert.equal(isPrivateR2Url('https://media.aheadterra.com/aheadterra/media/public/x.jpg'), false)

    const scene1Media = {
      id: '6b2c24798164e81e616e68db',
      prefix: '',
      _objectKey: '42cd30f6-93c0-4d69-b6bf-bef0440113b0',
      filename: 'nasa-1798055030173.jpg',
      url: 'https://b1d0aa9b3c81917a0f74af68f1e38fe2.r2.cloudflarestorage.com/aheadterra-media/aheadterra/media/public/42cd30f6-93c0-4d69-b6bf-bef0440113b0/nasa-1798055030173.jpg',
    }
    const scene2Media = {
      id: '6b2c4d5fc8418262906b4790',
      prefix: '',
      _objectKey: '70c0fc0b-0ed2-4c18-9553-43f2ca0e9264',
      filename: 'nasa-1798065497150-ebfe442e.jpg',
      url: 'https://b1d0aa9b3c81917a0f74af68f1e38fe2.r2.cloudflarestorage.com/aheadterra-media/aheadterra/media/public/70c0fc0b-0ed2-4c18-9553-43f2ca0e9264/nasa-1798065497150-ebfe442e.jpg',
    }

    assert.equal(
      resolvePublicMediaR2Key(scene1Media, 'aheadterra-media'),
      'aheadterra/media/public/42cd30f6-93c0-4d69-b6bf-bef0440113b0/nasa-1798055030173.jpg',
    )
    assert.equal(
      resolvePublicMediaR2Key(scene2Media, 'aheadterra-media'),
      'aheadterra/media/public/70c0fc0b-0ed2-4c18-9553-43f2ca0e9264/nasa-1798065497150-ebfe442e.jpg',
    )
    assert.equal(
      resolvePublicMediaR2Key({ prefix: 'aheadterra/media/public', _objectKey: 'uuid-1', filename: 'img.jpg' }, 'aheadterra-media'),
      'aheadterra/media/public/uuid-1/img.jpg',
    )

    const env = {
      R2_BUCKET: 'aheadterra-media',
      R2_ENDPOINT: 'https://b1d0aa9b3c81917a0f74af68f1e38fe2.r2.cloudflarestorage.com',
      R2_ACCESS_KEY_ID: 'key',
      R2_SECRET_ACCESS_KEY: 'secret',
    }
    const r2Keys = []
    const httpCalls = []
    const services = {
      downloadR2Object: async (key, destPath) => {
        r2Keys.push(key)
        await (await import('node:fs/promises')).writeFile(destPath, Buffer.from(`r2:${key}`))
        return { key, path: destPath, bytes: key.length + 3 }
      },
      downloadUrl: async (url) => {
        httpCalls.push(url)
        throw new Error('HTTP download must not be called for private R2 assets')
      },
    }

    const out1 = path.join(tmpDir, 'scene1.jpg')
    const out2 = path.join(tmpDir, 'scene2.jpg')
    await downloadAvatarMedia(scene1Media, out1, env, services)
    await downloadAvatarMedia(scene2Media, out2, env, services)

    assert.deepEqual(r2Keys, [
      'aheadterra/media/public/42cd30f6-93c0-4d69-b6bf-bef0440113b0/nasa-1798055030173.jpg',
      'aheadterra/media/public/70c0fc0b-0ed2-4c18-9553-43f2ca0e9264/nasa-1798065497150-ebfe442e.jpg',
    ])
    assert.deepEqual(httpCalls, [])
    assert.match((await readFile(out1)).toString('utf8'), /42cd30f6-93c0-4d69-b6bf-bef0440113b0/)
    assert.match((await readFile(out2)).toString('utf8'), /70c0fc0b-0ed2-4c18-9553-43f2ca0e9264/)

    // Fallback to flat aheadterra/media/public/<filename> when _objectKey path returns NoSuchKey
    const fallbackCalls = []
    const outFlat = path.join(tmpDir, 'scene2-flat.jpg')
    const usedKey = await downloadAvatarMedia(scene2Media, outFlat, env, {
      downloadR2Object: async (key, destPath) => {
        fallbackCalls.push(key)
        if (key.includes('70c0fc0b-0ed2-4c18-9553-43f2ca0e9264')) {
          throw Object.assign(new Error('NoSuchKey'), { code: 'media_download_failed' })
        }
        await (await import('node:fs/promises')).writeFile(destPath, Buffer.from(`flat:${key}`))
        return { key, path: destPath, bytes: key.length + 5 }
      },
      downloadUrl: async () => {
        throw new Error('HTTP must not be called')
      },
    })
    assert.equal(usedKey, 'aheadterra/media/public/nasa-1798065497150-ebfe442e.jpg')
    assert.deepEqual(fallbackCalls, [
      'aheadterra/media/public/70c0fc0b-0ed2-4c18-9553-43f2ca0e9264/nasa-1798065497150-ebfe442e.jpg',
      'aheadterra/media/public/nasa-1798065497150-ebfe442e.jpg',
    ])
    assert.match((await readFile(outFlat)).toString('utf8'), /nasa-1798065497150-ebfe442e\.jpg/)
  } finally {
    await rm(tmpDir, { recursive: true, force: true })
  }
})

test('r2-media-diagnostic enforces admin auth, allowlist, authenticated R2 GetObject, and image byte/content-type checks', async () => {
  const originalFetch = global.fetch
  try {
    // 1. Unauthenticated request is rejected with 403
    global.fetch = async () => new Response('{}', { status: 401 })
    const unauthRes = await handleAiVideoRequest(new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'r2-media-diagnostic' }),
    }), { getPayload: async () => ({}), env: { PAYLOAD_SECRET: 'test-secret' } })
    assert.equal(unauthRes.status, 403)

    // 2. Authenticated admin: non-allowlisted ID is rejected with 400
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-diag', email: 'admin@aheadterra.com', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const badIdRes = await handleAiVideoRequest(new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'r2-media-diagnostic', mediaIds: ['507f1f77bcf86cd799439099'] }),
    }), { getPayload: async () => ({}), env: { PAYLOAD_SECRET: 'test-secret' } })
    assert.equal(badIdRes.status, 400)
    assert.equal((await badIdRes.json()).reason, 'media_id_not_allowlisted')

    // 3. Allowlisted Aries candidate keys run HeadObject first, then GetObject only when HeadObject succeeds
    const headCalls = []
    const r2Keys = []
    const okRes = await handleAiVideoRequest(new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'r2-media-diagnostic' }),
    }), {
      getPayload: async () => ({}),
      env: {
        PAYLOAD_SECRET: 'test-secret',
        R2_BUCKET: 'aheadterra-media',
        R2_ENDPOINT: 'https://b1d0aa9b3c81917a0f74af68f1e38fe2.r2.cloudflarestorage.com',
        R2_ACCESS_KEY_ID: 'secret-key-id',
        R2_SECRET_ACCESS_KEY: 'secret-access-key',
      },
      services: {
        headR2Object: async (key) => {
          headCalls.push(key)
          return { key, contentType: 'image/jpeg', contentLength: 12 }
        },
        downloadR2Object: async (key, destPath) => {
          r2Keys.push(key)
          const { writeFile } = await import('node:fs/promises')
          await writeFile(destPath, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]))
          return { key, path: destPath, bytes: 12 }
        },
      },
    })

    assert.equal(okRes.status, 200)
    const data = await okRes.json()
    assert.equal(data.ok, true)
    assert.equal(data.results.length, 2)
    assert.deepEqual(headCalls, [
      'aheadterra/media/public/nasa-1798055030173.jpg',
      'aheadterra/media/public/nasa-1798065497150-ebfe442e.jpg',
    ])
    assert.deepEqual(r2Keys, headCalls)
    assert.equal(data.results[0].headOk, true)
    assert.equal(data.results[0].magicFormat, 'jpeg')
    assert.equal(data.results[1].headOk, true)
    assert.equal(data.results[1].magicFormat, 'jpeg')
    assert.doesNotMatch(JSON.stringify(data), /secret-key-id|secret-access-key/)

    // 4. When HeadObject fails, GetObject is NOT called
    const getAfterFail = []
    const failRes = await handleAiVideoRequest(new Request('https://cms.aheadterra.com/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'r2-media-diagnostic', mediaIds: ['6b2c24798164e81e616e68db'] }),
    }), {
      getPayload: async () => ({}),
      env: { PAYLOAD_SECRET: 'test-secret' },
      services: {
        headR2Object: async () => {
          throw Object.assign(new Error('Not found'), { code: 'media_head_failed', cause: { name: 'NotFound' } })
        },
        downloadR2Object: async (key) => {
          getAfterFail.push(key)
        },
      },
    })
    assert.equal(failRes.status, 200)
    const failData = await failRes.json()
    assert.equal(failData.ok, false)
    assert.equal(failData.results[0].headOk, false)
    assert.equal(failData.results[0].stage, 'head')
    assert.equal(getAfterFail.length, 0)
  } finally {
    global.fetch = originalFetch
  }
})
