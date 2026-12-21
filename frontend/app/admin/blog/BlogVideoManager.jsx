"use client"

import { useEffect, useRef, useState } from 'react'
import { getBrowserAheadTerraJwt, getCmsEndpoints } from '../../../lib/cmsEndpoints'
import { normalizeEditorError, uploadPublicMedia, validatePublicMediaImageSize } from '../../../lib/mediaUpload'

const DURATIONS = {
  short: [45, 60, 90],
  long: [300, 480, 600, 900, 1200],
}

export default function BlogVideoManager({ post, onClose }) {
  const [videoFormat, setVideoFormat] = useState('short')
  const [videoMode, setVideoMode] = useState('full-face-lipsync')
  const [durationSeconds, setDurationSeconds] = useState(60)
  const [avatarId, setAvatarId] = useState('')
  const [personalAvatar, setPersonalAvatar] = useState(null)
  const [media, setMedia] = useState([])
  const [jobs, setJobs] = useState([])
  const [active, setActive] = useState(null)
  const [script, setScript] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [working, setWorking] = useState('')
  const [syncQuotaConfirmed, setSyncQuotaConfirmed] = useState(false)
  const [syncLabsQuota, setSyncLabsQuota] = useState(null)
  const [youtubeConnection, setYoutubeConnection] = useState({ connected: false, verified: false })
  const [youtubeUrlInput, setYoutubeUrlInput] = useState('')
  const avatarInput = useRef(null)

  const token = () => getBrowserAheadTerraJwt()
  const request = async (body) => {
    const response = await fetch('/api/admin/blog/videos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token()}`,
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    })
    const payload = await response.json().catch(() => ({}))
    if (!response.ok || !payload?.ok) {
      const operationError = new Error(payload?.message || payload?.reason || 'Video operation failed.')
      if (payload?.job) operationError.job = payload.job
      throw operationError
    }
    return payload
  }

  useEffect(() => {
    Promise.all([
      request({ action: 'list', postId: post.id }),
      request({ action: 'vlog-settings' }),
      request({ action: 'youtube-status' }),
      fetch('/api/website-content/media', { headers: { Authorization: `Bearer ${token()}` }, cache: 'no-store' })
        .then((response) => response.ok ? response.json() : { docs: [] }),
    ]).then(([video, vlog, youtube, images]) => {
      setJobs(video.jobs || [])
      setActive(video.jobs?.[0] || null)
      setScript(video.jobs?.[0]?.script || '')
      setSyncLabsQuota(video.syncLabsQuota || null)
      setYoutubeConnection(youtube.connection || { connected: false, verified: false })
      setPersonalAvatar(vlog.settings?.personalAvatar || null)
      setAvatarId(String(vlog.settings?.personalAvatar?.id || ''))
      setMedia((images.docs || []).filter((item) => item.siteKey !== 'vlog'))
    }).catch((loadError) => setError(loadError.message))
  }, [post.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const updateActive = (job) => {
    setActive(job)
    setScript(job.script || '')
    setJobs((items) => [job, ...items.filter((item) => item.id !== job.id)])
  }

  const perform = async (label, body) => {
    setWorking(label)
    setError('')
    setStatus('')
    try {
      const payload = await request(body)
      if (payload.job) updateActive(payload.job)
      setStatus(`${label} completed.`)
      return payload
    } catch (operationError) {
      if (operationError.job) updateActive(operationError.job)
      setError(operationError.message)
      return null
    } finally {
      setWorking('')
    }
  }

  useEffect(() => {
    if (active?.syncLabsTest
      && ['PENDING', 'PROCESSING'].includes(String(active.syncLabsTest.providerStatus || '').toUpperCase())
      && !working) {
      const timer = window.setTimeout(() => {
        perform('Poll 15-second Sync Labs Test', {
          action: 'sync-labs-test-poll',
          postId: post.id,
          jobId: active.id,
          videoFormat: active.videoFormat,
          videoMode: active.videoMode,
          durationSeconds: active.durationSeconds,
        })
      }, 5000)
      return () => window.clearTimeout(timer)
    }
    const sceneIndex = (active?.scenes || []).findIndex((scene) => (
      scene.provider === 'sync-labs'
      && (
        ['PENDING', 'PROCESSING'].includes(String(scene.providerStatus || '').toUpperCase())
        || (scene.providerStatus === 'SUBMISSION_UNKNOWN' && scene.providerGenerationId)
      )
    ))
    if (sceneIndex < 0 || !active?.id || working) return undefined
    const timer = window.setTimeout(() => {
      perform(`Poll Sync Labs scene ${sceneIndex + 1}`, {
        action: 'sync-labs-poll',
        postId: post.id,
        jobId: active.id,
        sceneIndex,
        videoFormat: active.videoFormat,
        videoMode: active.videoMode,
        durationSeconds: active.durationSeconds,
      })
    }, 5000)
    return () => window.clearTimeout(timer)
  }, [active?.id, active?.updatedAt, active?.scenes, working]) // eslint-disable-line react-hooks/exhaustive-deps

  const createJob = async () => {
    const payload = await perform('Create video job', {
      action: 'create',
      postId: post.id,
      videoFormat,
      videoMode,
      durationSeconds,
      avatarId,
    })
    if (payload?.job) updateActive(payload.job)
  }

  const uploadPersonalAvatar = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
    const validation = validatePublicMediaImageSize(file)
    if (!allowedTypes.has(file.type) || validation) {
      setError(validation || 'Choose a JPG, PNG or WebP personal avatar.')
      event.target.value = ''
      return
    }
    setWorking('Upload My Avatar Photo')
    setError('')
    setStatus('')
    try {
      const uploaded = await uploadPublicMedia({
        file,
        altText: `My Personal Avatar - ${file.name}`,
        siteKey: 'vlog',
        token: token(),
      })
      if (!uploaded.ok || !uploaded.doc?.id) throw new Error(normalizeEditorError(uploaded.error, 'Avatar upload failed.'))
      const saved = await request({ action: 'save-personal-avatar', avatarId: String(uploaded.doc.id) })
      setPersonalAvatar(saved.settings?.personalAvatar || null)
      setAvatarId(String(uploaded.doc.id))
      setStatus('My Avatar Photo uploaded and saved.')
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      setWorking('')
      event.target.value = ''
    }
  }

  const removePersonalAvatar = async () => {
    setWorking('Remove My Avatar Photo')
    setError('')
    setStatus('')
    try {
      const saved = await request({ action: 'save-personal-avatar', avatarId: '' })
      setPersonalAvatar(saved.settings?.personalAvatar || null)
      if (avatarId === personalAvatar?.id) setAvatarId('')
      setStatus('My Avatar Photo removed.')
    } catch (removeError) {
      setError(removeError.message)
    } finally {
      setWorking('')
    }
  }

  const saveAndRender = async () => {
    if (!active) return
    const saved = await perform('Save script', {
      action: 'save-script',
      postId: post.id,
      jobId: active.id,
      script,
      videoFormat: active.videoFormat,
      videoMode: active.videoMode,
      durationSeconds: active.durationSeconds,
      avatarId,
    })
    if (!saved?.job) return
    let current = saved.job
    for (let index = 0; index < current.scenes.length; index += 1) {
      const rendered = await perform(`Render scene ${index + 1} of ${current.scenes.length}`, {
        action: 'render-scene',
        postId: post.id,
        jobId: active.id,
        sceneIndex: index,
        videoFormat: active.videoFormat,
        videoMode: active.videoMode,
        durationSeconds: active.durationSeconds,
        avatarId,
      })
      if (!rendered?.job) return
      current = rendered.job
    }
    await perform('Finalize preview', {
      action: 'finalize',
      postId: post.id,
      jobId: active.id,
      videoFormat: active.videoFormat,
      videoMode: active.videoMode,
      durationSeconds: active.durationSeconds,
    })
  }

  const runSyncLabsTest = async (sceneIndex) => {
    if (!active) return
    const selectedScene = active.scenes?.[sceneIndex]
    const isRetry = Boolean(
      selectedScene?.provider === 'sync-labs'
      && selectedScene?.providerIdempotencyKey
      && !selectedScene?.providerGenerationId,
    ) || ['FAILED', 'REJECTED'].includes(String(selectedScene?.providerStatus || ''))
    if (!isRetry) {
      const saved = await perform('Save script for Sync Labs Test', {
        action: 'save-script',
        postId: post.id,
        jobId: active.id,
        script,
        videoFormat: active.videoFormat,
        videoMode: active.videoMode,
        durationSeconds: active.durationSeconds,
        avatarId,
      })
      if (!saved?.job) return
    }
    const confirmation = await perform('Confirm Sync Labs free quota', {
      action: 'sync-labs-confirm-quota',
      postId: post.id,
      jobId: active.id,
      videoFormat: active.videoFormat,
      videoMode: active.videoMode,
      durationSeconds: active.durationSeconds,
    })
    if (!confirmation?.quotaConfirmationToken) return
    const submitted = await perform('Submit Sync Labs Test', {
      action: 'sync-labs-submit',
      postId: post.id,
      jobId: active.id,
      sceneIndex,
      quotaConfirmationToken: confirmation.quotaConfirmationToken,
      videoFormat: active.videoFormat,
      videoMode: active.videoMode,
      durationSeconds: active.durationSeconds,
      avatarId,
    })
    if (submitted?.syncLabsQuota) setSyncLabsQuota(submitted.syncLabsQuota)
    setSyncQuotaConfirmed(false)
  }

  const runIsolatedSyncLabsTest = async (sceneIndex) => {
    if (!active) return
    const confirmation = await perform('Confirm Sync Labs free quota', {
      action: 'sync-labs-confirm-quota',
      postId: post.id,
      jobId: active.id,
      videoFormat: active.videoFormat,
      videoMode: active.videoMode,
      durationSeconds: active.durationSeconds,
    })
    if (!confirmation?.quotaConfirmationToken) return
    const submitted = await perform('Submit 15-second Sync Labs Test', {
      action: 'sync-labs-test-submit',
      postId: post.id,
      jobId: active.id,
      sceneIndex,
      quotaConfirmationToken: confirmation.quotaConfirmationToken,
      videoFormat: active.videoFormat,
      videoMode: active.videoMode,
      durationSeconds: active.durationSeconds,
    })
    if (submitted?.syncLabsQuota) setSyncLabsQuota(submitted.syncLabsQuota)
    setSyncQuotaConfirmed(false)
  }

  return (
    <div className="blog-video-overlay" role="dialog" aria-modal="true" aria-labelledby="blog-video-title">
      <section className="blog-video-shell">
        <header>
          <div>
            <strong id="blog-video-title">AI Video Studio</strong>
            <span>{post.title}</span>
          </div>
          <button type="button" onClick={onClose}>Close</button>
        </header>
        <div className="blog-video-grid">
          <aside>
            <section className="blog-video-vlog-settings" id="vlog-settings" aria-labelledby="vlog-settings-title">
              <p>Vlog settings</p>
              <h2 id="vlog-settings-title">My Avatar Photo</h2>
              <p className="blog-video-settings-copy">Use this dedicated selection for future video-avatar workflows. It is not a Blog, Print or product image.</p>
              {personalAvatar ? (
                <>
                  <img src={personalAvatar.thumbnailUrl || personalAvatar.url} alt={personalAvatar.altText || 'My Personal Avatar'} />
                  <strong>{personalAvatar.altText || personalAvatar.filename}</strong>
                </>
              ) : <p className="blog-video-avatar-empty">No personal avatar saved.</p>}
              <input ref={avatarInput} className="blog-video-avatar-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPersonalAvatar} disabled={Boolean(working)} aria-label="Upload My Avatar Photo" />
              <div className="blog-video-settings-actions">
                <button type="button" disabled={Boolean(working)} onClick={() => avatarInput.current?.click()}>{personalAvatar ? 'Change' : 'Upload photo'}</button>
                {personalAvatar ? <button type="button" disabled={Boolean(working)} onClick={removePersonalAvatar}>Remove</button> : null}
              </div>
            </section>
            <h2>New video</h2>
            <label>Format<select value={videoFormat} onChange={(event) => { setVideoFormat(event.target.value); setDurationSeconds(DURATIONS[event.target.value][1] || DURATIONS[event.target.value][0]) }}><option value="short">Short — 9:16</option><option value="long">Long — 16:9</option></select></label>
            <label>Mode<select value={videoMode} onChange={(event) => setVideoMode(event.target.value)}><option value="full-face-lipsync">Full-face lip-sync</option><option value="intro-outro-anime">Anime intro/outro</option></select></label>
            <label>Target duration<select value={durationSeconds} onChange={(event) => setDurationSeconds(Number(event.target.value))}>{DURATIONS[videoFormat].map((duration) => <option key={duration} value={duration}>{duration < 120 ? `${duration} seconds` : `${duration / 60} minutes`}</option>)}</select></label>
            <label>Avatar<select value={avatarId} onChange={(event) => setAvatarId(event.target.value)}><option value="">Use post author avatar or featured image</option>{personalAvatar ? <option value={personalAvatar.id}>My Personal Avatar</option> : null}{media.map((item) => <option key={item.id} value={item.id}>{item.altText || item.filename}</option>)}</select></label>
            <button type="button" disabled={Boolean(working)} onClick={createJob}>Create job</button>
            <h2>History</h2>
            <div className="blog-video-history">
              {jobs.map((job) => (
                <article className={active?.id === job.id ? 'active' : ''} key={job.id}>
                  <button type="button" onClick={() => updateActive(job)}>
                    <strong>{job.videoFormat} · {job.provider?.startsWith('anime-fallback:') ? 'Anime fallback (legacy)' : job.videoMode}</strong>
                    <span>{job.status} · {new Date(job.updatedAt || job.createdAt).toLocaleDateString('en-IN')}</span>
                    <span>{job.avatarKind === 'personal-avatar' ? 'My Personal Avatar' : (job.avatarLabel || 'Post/default avatar')} · {job.provider || 'provider pending'}</span>
                  </button>
                  {job.outputUrl ? (
                    <div className="blog-video-history-links">
                      <a href={job.outputUrl} target="_blank" rel="noopener noreferrer" aria-label={`Preview ${job.title || `${job.videoFormat} video`}`}>Preview</a>
                      <a href={job.outputUrl} download={job.id ? `aheadterra-${job.videoFormat}-video-${job.id}.mp4` : undefined} aria-label={`Download ${job.title || `${job.videoFormat} video`}`}>Download</a>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          </aside>
          <main>
            {!active ? <p>Select or create a video job.</p> : (
              <>
                <div className="blog-video-actions">
                  <button type="button" disabled={Boolean(working)} onClick={() => perform('Generate Hindi script', { action: 'script', postId: post.id, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Generate Hindi script</button>
                  <button type="button" disabled={Boolean(working) || !script.trim()} onClick={saveAndRender}>Generate video scenes</button>
                  {active.status === 'lip-sync-failed' && active.videoMode === 'full-face-lipsync' ? <button type="button" disabled={Boolean(working)} onClick={() => perform('Use Anime Fallback', { action: 'use-anime-fallback', postId: post.id, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Use Anime Fallback</button> : null}
                  <button type="button" disabled={Boolean(working) || active.status !== 'preview-ready'} onClick={() => perform('Approve video', { action: 'approve', postId: post.id, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Approve preview</button>
                  <button type="button" disabled={Boolean(working) || !active.approved || Boolean(active.sitePublishedAt)} onClick={() => perform('Publish on AheadTerra', { action: 'publish-to-blog', postId: post.id, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>{active.sitePublishedAt ? 'Published on AheadTerra' : 'Publish on AheadTerra'}</button>
                  <button type="button" disabled={Boolean(working) || !active.approved} onClick={() => perform('Save to Video Library', { action: 'save-video-to-library', postId: post.id, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Save to Video Library</button>
                  <button type="button" disabled={Boolean(working) || !active.approved || Boolean(active.independentVideoPostId)} onClick={() => perform('Create Draft Video Post', { action: 'create-video-post', postId: post.id, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>{active.independentVideoPostId ? 'Video Post draft created' : 'Create Draft Video Post'}</button>
                  <button type="button" disabled={Boolean(working) || !active.approved} onClick={() => perform('Upload to YouTube', { action: 'upload', postId: post.id, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Upload to YouTube</button>
                </div>
                <p className="blog-video-workflow-note">AheadTerra publication embeds the approved R2 video on this Blog Post. YouTube upload is separate and requires its own manual action.</p>
                <section className="blog-video-youtube">
                  <strong>YouTube connection</strong>
                  {youtubeConnection.connected ? (
                    <span>{youtubeConnection.verified ? 'Verified' : 'Connected'} · {youtubeConnection.channelHandle || youtubeConnection.channelTitle || youtubeConnection.channelId}</span>
                  ) : <span>Not connected.</span>}
                  <div className="blog-video-settings-actions">
                    <a className="blog-video-link-button" href={`${getCmsEndpoints().origin}/api/cms-auth/youtube/connect`}>Connect YouTube</a>
                    <button type="button" disabled={Boolean(working) || !youtubeConnection.connected} onClick={async () => {
                      const result = await perform('Verify YouTube channel', { action: 'youtube-verify', postId: post.id, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })
                      if (result?.connection) setYoutubeConnection(result.connection)
                    }}>Verify Channel</button>
                  </div>
                  {active.approved && !active.youtubeUrl ? (
                    <div className="blog-video-youtube-url">
                      <input type="url" value={youtubeUrlInput} onChange={(event) => setYoutubeUrlInput(event.target.value)} placeholder="Existing https://youtu.be/... URL" aria-label="Existing YouTube video URL" />
                      <button type="button" disabled={Boolean(working) || !youtubeUrlInput.trim()} onClick={async () => {
                        const result = await perform('Attach existing YouTube URL', { action: 'set-youtube-url', postId: post.id, jobId: active.id, youtubeUrl: youtubeUrlInput, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })
                        if (result?.job) setYoutubeUrlInput('')
                      }}>Save URL</button>
                    </div>
                  ) : null}
                </section>
                <label>Hindi script<textarea rows={12} value={script} onChange={(event) => setScript(event.target.value)} /></label>
                <section className="blog-video-sync-test">
                  <strong>Sync Labs Test</strong>
                  <span>Explicit 15-second `sync-3` test only. Output is watermarked on the free plan and does not replace SadTalker.</span>
                  <span>AheadTerra tracked usage: {syncLabsQuota ? `${syncLabsQuota.localUsed}/${syncLabsQuota.localLimit} in a conservative 30-day window` : 'unknown'}.</span>
                  <label className="blog-video-sync-confirm">
                    <input type="checkbox" checked={syncQuotaConfirmed} onChange={(event) => setSyncQuotaConfirmed(event.target.checked)} />
                    I verified this Sync Labs account still has an available free generation and no other account use should exceed the remaining allowance.
                  </label>
                  {active.syncLabsTest ? (
                    <article className="blog-video-sync-artifact">
                      <strong>{active.syncLabsTest.label || '15-second Sync Labs Test'}</strong>
                      <span>{active.syncLabsTest.providerStatus || 'pending'} · {Number(active.syncLabsTest.trimmedDuration || 0).toFixed(1)}s</span>
                      {active.syncLabsTest.providerStatus === 'SUBMISSION_UNKNOWN' ? <button type="button" disabled={Boolean(working) || !syncQuotaConfirmed} onClick={async () => {
                        const confirmation = await perform('Confirm Sync test recovery', { action: 'sync-labs-confirm-quota', postId: post.id, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })
                        if (confirmation?.quotaConfirmationToken) await perform('Recover 15-second Sync Labs Test', { action: 'sync-labs-test-reconcile', postId: post.id, jobId: active.id, quotaConfirmationToken: confirmation.quotaConfirmationToken, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })
                      }}>Recover existing test</button> : null}
                      {active.syncLabsTest.providerGenerationId && ['PENDING', 'PROCESSING'].includes(active.syncLabsTest.providerStatus) ? <button type="button" disabled={Boolean(working)} onClick={() => perform('Poll 15-second Sync Labs Test', { action: 'sync-labs-test-poll', postId: post.id, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Poll test</button> : null}
                      {active.syncLabsTest.providerStatus === 'COMPLETED' && !active.syncLabsTest.outputUrl ? <button type="button" disabled={Boolean(working)} onClick={() => perform('Retry Sync test R2 copy', { action: 'sync-labs-test-poll', postId: post.id, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Retry R2 copy</button> : null}
                      {active.syncLabsTest.outputUrl ? <video controls preload="metadata" src={active.syncLabsTest.outputUrl}>15-second Sync Labs Test preview</video> : null}
                      {active.syncLabsTest.error ? <p className="blog-video-error">{active.syncLabsTest.error}</p> : null}
                    </article>
                  ) : null}
                </section>
                <div className="blog-video-scenes">
                  {(active.scenes || []).map((scene, index) => <article key={`${scene.order}-${index}`}>
                    <strong>{scene.heading}</strong>
                    <span>Scene {index + 1} · {scene.status} · {scene.estimatedDuration || 0}s · {scene.provider || 'pending'}{scene.providerStatus ? ` · ${scene.providerStatus}` : ''}</span>
                    {scene.providerGenerationId ? <span>Provider task: {scene.providerGenerationId}</span> : null}
                    <p>{scene.narration}</p>
                    <div className="blog-video-scene-actions">
                      <button type="button" disabled={Boolean(working)} onClick={() => perform(`Regenerate scene ${index + 1}`, { action: 'render-scene', postId: post.id, jobId: active.id, sceneIndex: index, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Regenerate</button>
                      <button type="button" disabled={Boolean(working) || !syncQuotaConfirmed || Boolean(active.syncLabsTest) || scene.provider === 'sync-labs'} onClick={() => runIsolatedSyncLabsTest(index)}>15-second Sync Labs Test</button>
                      {scene.provider === 'sync-labs' && scene.providerGenerationId && ['PENDING', 'PROCESSING', 'SUBMISSION_UNKNOWN'].includes(scene.providerStatus) ? <button type="button" disabled={Boolean(working)} onClick={() => perform(`Poll Sync Labs scene ${index + 1}`, { action: 'sync-labs-poll', postId: post.id, jobId: active.id, sceneIndex: index, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Poll now</button> : null}
                      {scene.provider === 'sync-labs' && scene.submissionNeedsReconciliation ? <button type="button" disabled={Boolean(working) || !syncQuotaConfirmed} onClick={() => runSyncLabsTest(index)}>Reconcile submission</button> : null}
                      {scene.provider === 'sync-labs' && ['FAILED', 'REJECTED'].includes(scene.providerStatus) ? <button type="button" disabled={Boolean(working) || !syncQuotaConfirmed} onClick={() => runSyncLabsTest(index)}>Retry same Sync request</button> : null}
                      {scene.provider === 'sync-labs' && scene.providerStatus === 'COMPLETED' && !scene.videoKey ? <button type="button" disabled={Boolean(working)} onClick={() => perform(`Retry Sync Labs R2 copy for scene ${index + 1}`, { action: 'sync-labs-poll', postId: post.id, jobId: active.id, sceneIndex: index, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Retry R2 copy</button> : null}
                    </div>
                    {scene.videoUrl && scene.provider === 'sync-labs' ? <video controls preload="metadata" src={scene.videoUrl}>Sync Labs R2 preview</video> : null}
                    {scene.error ? <p className="blog-video-error" role="alert">{scene.error}</p> : null}
                  </article>)}
                </div>
                {active.outputUrl ? <video controls preload="metadata" src={active.outputUrl}>Video preview</video> : null}
                {active.youtubeUrl ? <p className="blog-video-success">YouTube: <a href={active.youtubeUrl} target="_blank" rel="noopener noreferrer">{active.youtubeUrl}</a></p> : null}
                {active.lastError ? <p className="blog-video-error" role="alert">{active.videoMode === 'full-face-lipsync' ? 'Lip-sync failed. ' : ''}{active.lastError}</p> : null}
              </>
            )}
            {working ? <p role="status">{working}…</p> : null}
            {status ? <p className="blog-video-success" role="status">{status}</p> : null}
            {error ? <p className="blog-video-error" role="alert">{error}</p> : null}
          </main>
        </div>
      </section>
      <style jsx>{`
        .blog-video-overlay{position:fixed;inset:0;z-index:10090;display:grid;place-items:center;padding:12px;background:rgba(8,24,48,.82)}
        .blog-video-shell{width:min(1260px,100%);max-height:calc(100vh - 24px);overflow:auto;border-radius:16px;background:#fff;color:#172033;box-shadow:0 30px 90px rgba(0,0,0,.35)}
        header{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #dbe3ee;background:#fff;padding:14px 18px}header strong,header span{display:block}header span{margin-top:3px;color:#64748b;font-size:12px}
        button{border:1px solid #64748b;border-radius:8px;background:#fff;color:#172033;padding:8px 10px;cursor:pointer}
        .blog-video-grid{display:grid;grid-template-columns:300px minmax(0,1fr)}aside{display:grid;align-content:start;gap:10px;border-right:1px solid #dbe3ee;background:#f8fafc;padding:18px}main{min-width:0;padding:18px}
        h2{margin:8px 0;font-size:18px}label{display:grid;gap:5px;font-weight:750}select,textarea{box-sizing:border-box;width:100%;border:1px solid #64748b;border-radius:8px;background:#fff;color:#172033;padding:9px}textarea{resize:vertical;font:inherit;line-height:1.55}
        .blog-video-vlog-settings{display:grid;gap:7px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;padding:12px}.blog-video-vlog-settings>p:first-child{margin:0;color:#0369a1;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}.blog-video-vlog-settings h2{margin:0}.blog-video-settings-copy,.blog-video-avatar-empty{margin:0;color:#64748b;font-size:12px;line-height:1.45}.blog-video-vlog-settings img{width:100%;max-height:190px;border-radius:8px;background:#e2e8f0;object-fit:cover;object-position:center}.blog-video-vlog-settings strong{font-size:12px;overflow-wrap:anywhere}.blog-video-avatar-input{display:none}.blog-video-settings-actions{display:flex;gap:7px}.blog-video-settings-actions button{flex:1}
        .blog-video-history{display:grid;gap:6px}.blog-video-history article{display:grid;gap:5px;border:1px solid #64748b;border-radius:8px;background:#fff;padding:5px}.blog-video-history article.active{border-color:#0369a1;background:#e0f2fe}.blog-video-history article>button{display:grid;width:100%;border:0;text-align:left}.blog-video-history article.active>button{background:#e0f2fe}.blog-video-history span{color:#64748b;font-size:11px}.blog-video-history-links{display:flex;gap:8px;padding:0 5px 3px}.blog-video-history-links a{color:#075985;font-size:12px;font-weight:750;text-underline-offset:2px}
        .blog-video-actions{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.blog-video-sync-test{display:grid;gap:6px;margin:12px 0;border:1px solid #7dd3fc;border-radius:10px;background:#f0f9ff;padding:12px}.blog-video-sync-test span{color:#475569;font-size:12px}.blog-video-sync-confirm{grid-template-columns:auto 1fr;align-items:start;font-size:12px}.blog-video-scenes{display:grid;gap:10px;margin-top:14px}.blog-video-scenes article{border:1px solid #dbe3ee;border-radius:10px;padding:12px}.blog-video-scenes article strong,.blog-video-scenes article span{display:block}.blog-video-scenes article span{color:#64748b;font-size:12px}.blog-video-scenes article p{white-space:pre-wrap}.blog-video-scene-actions{display:flex;flex-wrap:wrap;gap:8px}.blog-video-scene-actions button:disabled{cursor:not-allowed;opacity:.55}
        video{display:block;width:100%;max-height:520px;margin-top:16px;border-radius:12px;background:#000}.blog-video-workflow-note{margin:-3px 0 14px;color:#475569;font-size:12px;line-height:1.5}.blog-video-youtube{display:grid;gap:8px;margin-bottom:14px;border:1px solid #cbd5e1;border-radius:10px;padding:12px;background:#f8fafc}.blog-video-youtube>span{color:#475569;font-size:12px}.blog-video-link-button{display:inline-grid;place-items:center;flex:1;border:1px solid #64748b;border-radius:8px;background:#fff;color:#172033;padding:8px 10px;text-decoration:none}.blog-video-youtube-url{display:flex;gap:8px}.blog-video-youtube-url input{min-width:0;flex:1;border:1px solid #64748b;border-radius:8px;padding:8px}.blog-video-success{color:#166534;font-weight:700}.blog-video-error{color:#991b1b;font-weight:700}
        @media(max-width:800px){.blog-video-grid{grid-template-columns:1fr}aside{border-right:0;border-bottom:1px solid #dbe3ee}.blog-video-actions{display:grid;grid-template-columns:1fr 1fr}}
      `}</style>
    </div>
  )
}
