import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import nextEnv from '@next/env'
import { MongoClient, ObjectId } from 'mongodb'

const target = Object.freeze({
  jobId: '6b2e60fb6334ab1625d76d3f',
  sceneIndex: 0,
  updatedAt: '2026-12-26T18:43:51.823Z',
  candidateIds: Object.freeze([
    'a63da172-d8f0-4e7c-b688-e47b30a49c67',
    'f1c0ebe4-493f-467c-82a3-cde0a2dcbb96',
    'dbf7287b-9789-4eba-bcb6-47108db2521c',
  ]),
})

const minimumStaleAgeMs = 5 * 60 * 1000

function assertRecoverable(job, now) {
  const scene = job?.scenes?.[target.sceneIndex]
  if (String(job?._id || '') !== target.jobId
    || job.status !== 'rendering'
    || job.updatedAt?.toISOString?.() !== target.updatedAt
    || !scene
    || scene.status !== 'rendering'
    || scene.videoKey
    || scene.renderedAt
    || !scene.audioKey
    || scene.audioApproved !== true
    || scene.scriptApproved !== true
    || scene.visualApproved !== true
    || (scene.visualCandidates || []).length !== 3
    || (scene.selectedVisualCandidates || []).length !== 3
    || JSON.stringify((scene.visualCandidates || []).map((item) => item.candidateId)) !== JSON.stringify(target.candidateIds)
    || JSON.stringify((scene.selectedVisualCandidates || []).map((item) => item.candidateId)) !== JSON.stringify(target.candidateIds)) {
    throw Object.assign(new Error('The target job no longer matches the verified stale-render state.'), {
      code: 'stale_scene_recovery_state_mismatch',
    })
  }
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())
    || now.getTime() - job.updatedAt.getTime() < minimumStaleAgeMs) {
    throw Object.assign(new Error('The target render is not old enough for stale recovery.'), {
      code: 'stale_scene_recovery_not_stale',
    })
  }
  return scene
}

function preservedSceneState(job) {
  const scene = job.scenes[target.sceneIndex]
  return JSON.stringify({
    audioKey: scene.audioKey,
    subtitleKey: scene.subtitleKey,
    audioDurationSec: scene.audioDurationSec,
    audioApproved: scene.audioApproved,
    scriptApproved: scene.scriptApproved,
    visualApproved: scene.visualApproved,
    visualMedia: scene.visualMedia,
    visualCandidates: scene.visualCandidates,
    selectedVisualCandidates: scene.selectedVisualCandidates,
    visualTimeline: job.visualTimeline,
    visualTimelineApproved: job.visualTimelineApproved,
    visualTimelineApprovedAt: job.visualTimelineApprovedAt,
    visualTimelineApprovalSignature: job.visualTimelineApprovalSignature,
  })
}

export async function recoverKnownStaleSceneRender(collection, {
  confirmedNoActiveRender = false,
  now = new Date(),
} = {}) {
  if (confirmedNoActiveRender !== true) {
    throw Object.assign(new Error('Confirm that no render invocation is active before recovery.'), {
      code: 'stale_scene_recovery_active_render_not_ruled_out',
    })
  }

  const id = new ObjectId(target.jobId)
  const updatedAt = new Date(target.updatedAt)
  const projection = {
    _id: 1,
    status: 1,
    updatedAt: 1,
    scenes: 1,
    visualTimeline: 1,
    visualTimelineApproved: 1,
    visualTimelineApprovedAt: 1,
    visualTimelineApprovalSignature: 1,
  }
  const job = await collection.findOne({ _id: id }, { projection })
  const scene = assertRecoverable(job, now)
  const preservedBefore = preservedSceneState(job)
  const scenePath = `scenes.${target.sceneIndex}`
  const filter = {
    _id: id,
    status: 'rendering',
    updatedAt,
    [`${scenePath}.status`]: 'rendering',
    [`${scenePath}.videoKey`]: { $in: [null, ''] },
    [`${scenePath}.renderedAt`]: { $in: [null, ''] },
    [`${scenePath}.audioKey`]: scene.audioKey,
    [`${scenePath}.audioApproved`]: true,
    [`${scenePath}.scriptApproved`]: true,
    [`${scenePath}.visualApproved`]: true,
    [`${scenePath}.visualCandidates`]: scene.visualCandidates,
    [`${scenePath}.selectedVisualCandidates`]: scene.selectedVisualCandidates,
    visualTimeline: job.visualTimeline,
    visualTimelineApproved: job.visualTimelineApproved,
    visualTimelineApprovedAt: job.visualTimelineApprovedAt,
    visualTimelineApprovalSignature: job.visualTimelineApprovalSignature,
  }
  const recoveredAt = new Date(now)
  const result = await collection.updateOne(filter, {
    $set: {
      status: 'failed',
      [`${scenePath}.status`]: 'failed',
      updatedAt: recoveredAt,
    },
  })
  if (result.matchedCount !== 1 || result.modifiedCount !== 1) {
    throw Object.assign(new Error('The target changed during recovery; no state was reset.'), {
      code: 'stale_scene_recovery_compare_and_set_failed',
    })
  }

  const recovered = await collection.findOne({ _id: id }, { projection })
  if (recovered?.status !== 'failed'
    || recovered.scenes?.[target.sceneIndex]?.status !== 'failed'
    || preservedSceneState(recovered) !== preservedBefore) {
    throw Object.assign(new Error('Recovery changed protected scene state unexpectedly.'), {
      code: 'stale_scene_recovery_preservation_failed',
    })
  }

  return {
    jobId: target.jobId,
    sceneNumber: target.sceneIndex + 1,
    previousStatus: 'rendering',
    status: 'failed',
    recoveredAt: recoveredAt.toISOString(),
    audioPreserved: recovered.scenes[target.sceneIndex].audioKey === scene.audioKey,
    selectedCandidateIds: recovered.scenes[target.sceneIndex].selectedVisualCandidates.map((item) => item.candidateId),
    approvalsPreserved: {
      audio: recovered.scenes[target.sceneIndex].audioApproved === true,
      script: recovered.scenes[target.sceneIndex].scriptApproved === true,
      visual: recovered.scenes[target.sceneIndex].visualApproved === true,
    },
    renderRetried: false,
  }
}

const isMain = process.argv[1]
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href

if (isMain) {
  if (!process.argv.includes('--confirm-no-active-render')) {
    throw new Error('Refusing recovery without --confirm-no-active-render.')
  }
  process.chdir(resolve(dirname(fileURLToPath(import.meta.url)), '..'))
  nextEnv.loadEnvConfig(process.cwd())
  const uri = process.env.DATABASE_URL
  if (!uri) throw new Error('DATABASE_URL is unavailable; no database update was attempted.')

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 })
  try {
    await client.connect()
    const result = await recoverKnownStaleSceneRender(
      client.db().collection('ai-video-jobs'),
      { confirmedNoActiveRender: true },
    )
    console.log(JSON.stringify(result, null, 2))
  } finally {
    await client.close().catch(() => {})
  }
}
