"use client"

import { useEffect, useState } from 'react'
import { getBrowserAheadTerraJwt } from '../../../lib/cmsEndpoints'

const DURATIONS = {
  short: [45, 60, 90],
  long: [300, 480, 600, 900, 1200],
}

export default function BlogVideoManager({ post, onClose }) {
  const [videoFormat, setVideoFormat] = useState('short')
  const [videoMode, setVideoMode] = useState('full-face-lipsync')
  const [durationSeconds, setDurationSeconds] = useState(60)
  const [avatarId, setAvatarId] = useState('')
  const [media, setMedia] = useState([])
  const [jobs, setJobs] = useState([])
  const [active, setActive] = useState(null)
  const [script, setScript] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [working, setWorking] = useState('')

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
    if (!response.ok || !payload?.ok) throw new Error(payload?.message || payload?.reason || 'Video operation failed.')
    return payload
  }

  useEffect(() => {
    Promise.all([
      request({ action: 'list', postId: post.id }),
      fetch('/api/website-content/media', { headers: { Authorization: `Bearer ${token()}` }, cache: 'no-store' })
        .then((response) => response.ok ? response.json() : { docs: [] }),
    ]).then(([video, images]) => {
      setJobs(video.jobs || [])
      setActive(video.jobs?.[0] || null)
      setScript(video.jobs?.[0]?.script || '')
      setMedia(images.docs || [])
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
      setError(operationError.message)
      return null
    } finally {
      setWorking('')
    }
  }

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
            <h2>New video</h2>
            <label>Format<select value={videoFormat} onChange={(event) => { setVideoFormat(event.target.value); setDurationSeconds(DURATIONS[event.target.value][1] || DURATIONS[event.target.value][0]) }}><option value="short">Short — 9:16</option><option value="long">Long — 16:9</option></select></label>
            <label>Mode<select value={videoMode} onChange={(event) => setVideoMode(event.target.value)}><option value="full-face-lipsync">Full-face lip-sync</option><option value="intro-outro-anime">Anime intro/outro</option></select></label>
            <label>Target duration<select value={durationSeconds} onChange={(event) => setDurationSeconds(Number(event.target.value))}>{DURATIONS[videoFormat].map((duration) => <option key={duration} value={duration}>{duration < 120 ? `${duration} seconds` : `${duration / 60} minutes`}</option>)}</select></label>
            <label>Avatar<select value={avatarId} onChange={(event) => setAvatarId(event.target.value)}><option value="">Use post author avatar or featured image</option>{media.map((item) => <option key={item.id} value={item.id}>{item.altText || item.filename}</option>)}</select></label>
            <button type="button" disabled={Boolean(working)} onClick={createJob}>Create job</button>
            <h2>History</h2>
            <div className="blog-video-history">
              {jobs.map((job) => (
                <article className={active?.id === job.id ? 'active' : ''} key={job.id}>
                  <button type="button" onClick={() => updateActive(job)}>
                    <strong>{job.videoFormat} · {job.videoMode}</strong>
                    <span>{job.status} · {new Date(job.updatedAt || job.createdAt).toLocaleDateString('en-IN')}</span>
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
                  <button type="button" disabled={Boolean(working) || active.status !== 'preview-ready'} onClick={() => perform('Approve video', { action: 'approve', postId: post.id, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Approve preview</button>
                  <button type="button" disabled={Boolean(working) || !active.approved} onClick={() => perform('Upload to YouTube', { action: 'upload', postId: post.id, jobId: active.id, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Upload approved video</button>
                </div>
                <label>Hindi script<textarea rows={12} value={script} onChange={(event) => setScript(event.target.value)} /></label>
                <div className="blog-video-scenes">
                  {(active.scenes || []).map((scene, index) => <article key={`${scene.order}-${index}`}><strong>{scene.heading}</strong><span>Scene {index + 1} · {scene.status} · {scene.estimatedDuration || 0}s · {scene.provider || 'pending'}</span><p>{scene.narration}</p><button type="button" disabled={Boolean(working)} onClick={() => perform(`Regenerate scene ${index + 1}`, { action: 'render-scene', postId: post.id, jobId: active.id, sceneIndex: index, videoFormat: active.videoFormat, videoMode: active.videoMode, durationSeconds: active.durationSeconds })}>Regenerate</button></article>)}
                </div>
                {active.outputUrl ? <video controls preload="metadata" src={active.outputUrl}>Video preview</video> : null}
                {active.youtubeUrl ? <p className="blog-video-success">YouTube: <a href={active.youtubeUrl} target="_blank" rel="noopener noreferrer">{active.youtubeUrl}</a></p> : null}
                {active.lastError ? <p className="blog-video-error">{active.lastError}</p> : null}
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
        .blog-video-history{display:grid;gap:6px}.blog-video-history article{display:grid;gap:5px;border:1px solid #64748b;border-radius:8px;background:#fff;padding:5px}.blog-video-history article.active{border-color:#0369a1;background:#e0f2fe}.blog-video-history article>button{display:grid;width:100%;border:0;text-align:left}.blog-video-history article.active>button{background:#e0f2fe}.blog-video-history span{color:#64748b;font-size:11px}.blog-video-history-links{display:flex;gap:8px;padding:0 5px 3px}.blog-video-history-links a{color:#075985;font-size:12px;font-weight:750;text-underline-offset:2px}
        .blog-video-actions{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.blog-video-scenes{display:grid;gap:10px;margin-top:14px}.blog-video-scenes article{border:1px solid #dbe3ee;border-radius:10px;padding:12px}.blog-video-scenes article strong,.blog-video-scenes article span{display:block}.blog-video-scenes article span{color:#64748b;font-size:12px}.blog-video-scenes article p{white-space:pre-wrap}
        video{display:block;width:100%;max-height:520px;margin-top:16px;border-radius:12px;background:#000}.blog-video-success{color:#166534;font-weight:700}.blog-video-error{color:#991b1b;font-weight:700}
        @media(max-width:800px){.blog-video-grid{grid-template-columns:1fr}aside{border-right:0;border-bottom:1px solid #dbe3ee}.blog-video-actions{display:grid;grid-template-columns:1fr 1fr}}
      `}</style>
    </div>
  )
}
