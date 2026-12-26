import test from 'node:test'
import assert from 'node:assert/strict'
import { recoverKnownStaleSceneRender } from '../scripts/recover-stale-scene-render.mjs'

const TARGET_ID = '6b2e60fb6334ab1625d76d3f'
const UPDATED_AT = new Date('2026-12-26T18:43:51.823Z')
const CANDIDATE_IDS = [
  'a63da172-d8f0-4e7c-b688-e47b30a49c67',
  'f1c0ebe4-493f-467c-82a3-cde0a2dcbb96',
  'dbf7287b-9789-4eba-bcb6-47108db2521c',
]

function createJob() {
  return {
    _id: TARGET_ID,
    status: 'rendering',
    updatedAt: new Date(UPDATED_AT),
    visualTimeline: [{ order: 0, visualMedia: 'global-media', durationSeconds: 30 }],
    visualTimelineApproved: true,
    visualTimelineApprovedAt: '2026-12-26T18:40:00.000Z',
    visualTimelineApprovalSignature: 'v1:approved-arrangement',
    scenes: [{
      status: 'rendering',
      audioKey: 'scene-1-audio.mp3',
      subtitleKey: 'scene-1.vtt',
      audioDurationSec: 30,
      audioApproved: true,
      scriptApproved: true,
      visualApproved: true,
      visualMedia: 'scene-media-1',
      visualCandidates: CANDIDATE_IDS.map((candidateId, index) => ({
        candidateId,
        visualMedia: `candidate-media-${index + 1}`,
      })),
      selectedVisualCandidates: CANDIDATE_IDS.map((candidateId, index) => ({
        candidateId,
        visualMedia: `candidate-media-${index + 1}`,
      })),
      videoKey: '',
      renderedAt: null,
    }],
  }
}

function createCollection(job) {
  let updateCalls = 0
  return {
    get updateCalls() { return updateCalls },
    async findOne(filter) {
      assert.equal(String(filter._id), TARGET_ID)
      return structuredClone(job)
    },
    async updateOne(filter, update) {
      updateCalls += 1
      assert.equal(String(filter._id), TARGET_ID)
      assert.equal(filter.status, 'rendering')
      assert.equal(filter['scenes.0.status'], 'rendering')
      assert.equal(filter.updatedAt.toISOString(), UPDATED_AT.toISOString())
      assert.equal(filter['scenes.0.audioKey'], job.scenes[0].audioKey)
      assert.deepEqual(filter['scenes.0.visualCandidates'], job.scenes[0].visualCandidates)
      assert.deepEqual(filter['scenes.0.selectedVisualCandidates'], job.scenes[0].selectedVisualCandidates)
      assert.deepEqual(filter.visualTimeline, job.visualTimeline)
      assert.equal(filter.visualTimelineApprovalSignature, job.visualTimelineApprovalSignature)
      assert.deepEqual(Object.keys(update.$set).sort(), ['scenes.0.status', 'status', 'updatedAt'].sort())
      if (job.updatedAt.toISOString() !== filter.updatedAt.toISOString()
        || job.status !== filter.status
        || job.scenes[0].status !== filter['scenes.0.status']) {
        return { matchedCount: 0, modifiedCount: 0 }
      }
      job.status = update.$set.status
      job.scenes[0].status = update.$set['scenes.0.status']
      job.updatedAt = update.$set.updatedAt
      return { matchedCount: 1, modifiedCount: 1 }
    },
  }
}

test('recovers only the known stale render and preserves its audio, approvals, candidates, and visual arrangement', async () => {
  const job = createJob()
  const before = structuredClone(job)
  const collection = createCollection(job)
  const result = await recoverKnownStaleSceneRender(collection, {
    confirmedNoActiveRender: true,
    now: new Date('2026-12-27T00:46:00.000Z'),
  })

  assert.equal(result.jobId, TARGET_ID)
  assert.equal(result.sceneNumber, 1)
  assert.equal(result.status, 'failed')
  assert.equal(result.renderRetried, false)
  assert.deepEqual(result.selectedCandidateIds, CANDIDATE_IDS)
  assert.deepEqual(result.approvalsPreserved, { audio: true, script: true, visual: true })
  assert.equal(result.audioPreserved, true)
  assert.equal(collection.updateCalls, 1)

  const expected = structuredClone(before)
  expected.status = 'failed'
  expected.scenes[0].status = 'failed'
  expected.updatedAt = new Date('2026-12-27T00:46:00.000Z')
  assert.deepEqual(job, expected, 'Only job/scene status and updatedAt may change')
})

test('refuses recovery without active-render confirmation or when the verified timestamp changed', async () => {
  const job = createJob()
  const collection = createCollection(job)
  await assert.rejects(
    recoverKnownStaleSceneRender(collection, { now: new Date('2026-12-27T00:46:00.000Z') }),
    { code: 'stale_scene_recovery_active_render_not_ruled_out' },
  )

  job.updatedAt = new Date('2026-12-26T18:44:00.000Z')
  await assert.rejects(
    recoverKnownStaleSceneRender(collection, {
      confirmedNoActiveRender: true,
      now: new Date('2026-12-27T00:46:00.000Z'),
    }),
    { code: 'stale_scene_recovery_state_mismatch' },
  )
  assert.equal(collection.updateCalls, 0)
  assert.equal(job.status, 'rendering')
  assert.equal(job.scenes[0].status, 'rendering')
})
