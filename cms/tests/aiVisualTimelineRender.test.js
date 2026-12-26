import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import sharp from 'sharp'
import {
  buildSceneAwareVisualSegments,
  getFfmpegPath,
  probeMediaDuration,
  renderVisualTimelineVideo,
} from '../lib/aiVideo.js'

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(getFfmpegPath(), args, { stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', (chunk) => { stderr += chunk.toString() })
    child.on('error', reject)
    child.on('close', (code) => code === 0 ? resolve() : reject(new Error(stderr || `ffmpeg ${code}`)))
  })
}

test('renderVisualTimelineVideo is exported and renders selected visuals across the audio duration', { timeout: 30_000 }, async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'aheadterra-visual-timeline-export-'))
  try {
    const redPath = path.join(directory, 'red.png')
    const bluePath = path.join(directory, 'blue.png')
    const audioSourcePath = path.join(directory, 'audio-source.mp4')
    const outputPath = path.join(directory, 'final.mp4')
    await runFfmpeg(['-y', '-f', 'lavfi', '-i', 'color=c=red:s=320x180:d=1', '-frames:v', '1', redPath])
    await runFfmpeg(['-y', '-f', 'lavfi', '-i', 'color=c=blue:s=320x180:d=1', '-frames:v', '1', bluePath])
    await runFfmpeg([
      '-y',
      '-f', 'lavfi',
      '-i', 'color=c=black:s=320x180:d=4',
      '-f', 'lavfi',
      '-i', 'sine=frequency=440:duration=4',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      audioSourcePath,
    ])

    await renderVisualTimelineVideo({
      visualPaths: [redPath, bluePath],
      audioSourcePath,
      outputPath,
      spec: { width: 320, height: 180, videoFormat: 'long' },
    })
    assert.ok(Math.abs(await probeMediaDuration(outputPath) - 4) < 0.3)

    const sample = async (time, filename) => {
      const samplePath = path.join(directory, filename)
      await runFfmpeg(['-y', '-ss', String(time), '-i', outputPath, '-frames:v', '1', samplePath])
      return sharp(samplePath).raw().toBuffer({ resolveWithObject: true })
    }
    const first = await sample(0.5, 'first.png')
    const second = await sample(3, 'second.png')
    assert.ok(first.data[0] > first.data[2], 'the first visual should occupy the first half')
    assert.ok(second.data[2] > second.data[0], 'the second visual should occupy the second half')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('scene-aware timeline renders all three candidates in equal scene thirds and preserves global visuals outside', { timeout: 45_000 }, async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'aheadterra-scene-visual-sequence-'))
  try {
    const colorPaths = {}
    for (const color of ['yellow', 'red', 'green', 'blue', 'cyan']) {
      const imagePath = path.join(directory, `${color}.png`)
      await runFfmpeg(['-y', '-f', 'lavfi', '-i', `color=c=${color}:s=320x180:d=1`, '-frames:v', '1', imagePath])
      colorPaths[color] = imagePath
    }
    const audioSourcePath = path.join(directory, 'audio-source.mp4')
    const outputPath = path.join(directory, 'scene-aware-final.mp4')
    await runFfmpeg([
      '-y',
      '-f', 'lavfi',
      '-i', 'color=c=black:s=320x180:d=6',
      '-f', 'lavfi',
      '-i', 'sine=frequency=440:duration=6',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      audioSourcePath,
    ])

    const visualSegments = buildSceneAwareVisualSegments({
      totalDurationSeconds: 6,
      globalVisualPaths: [colorPaths.yellow, colorPaths.cyan],
      sceneDurations: [2, 2, 2],
      sceneVisualSequences: [null, [colorPaths.red, colorPaths.green, colorPaths.blue], null],
    })
    assert.deepEqual(visualSegments.map((segment) => segment.visualPath), [
      colorPaths.yellow,
      colorPaths.red,
      colorPaths.green,
      colorPaths.blue,
      colorPaths.cyan,
    ])
    assert.ok(Math.abs(visualSegments[1].durationSeconds - (2 / 3)) < 0.000001)
    assert.ok(Math.abs(visualSegments[2].durationSeconds - (2 / 3)) < 0.000001)
    assert.ok(Math.abs(visualSegments[3].durationSeconds - (2 / 3)) < 0.000001)

    await renderVisualTimelineVideo({
      visualSegments,
      audioSourcePath,
      outputPath,
      spec: { width: 320, height: 180, videoFormat: 'long' },
    })
    assert.ok(Math.abs(await probeMediaDuration(outputPath) - 6) < 0.3)
    await runFfmpeg(['-y', '-i', outputPath, '-map', '0:a:0', '-f', 'null', '-'])

    const sample = async (time, filename) => {
      const samplePath = path.join(directory, filename)
      await runFfmpeg(['-y', '-ss', String(time), '-i', outputPath, '-frames:v', '1', samplePath])
      const { data, info } = await sharp(samplePath).raw().toBuffer({ resolveWithObject: true })
      const offset = (Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)) * info.channels
      return { red: data[offset], green: data[offset + 1], blue: data[offset + 2] }
    }
    const samples = {
      globalBefore: await sample(1, 'global-before.png'),
      firstBeforeBoundary: await sample(2 + 2 / 3 - 0.06, 'first-before-boundary.png'),
      secondAfterBoundary: await sample(2 + 2 / 3 + 0.06, 'second-after-boundary.png'),
      secondBeforeBoundary: await sample(2 + 4 / 3 - 0.06, 'second-before-boundary.png'),
      thirdAfterBoundary: await sample(2 + 4 / 3 + 0.06, 'third-after-boundary.png'),
      globalAfter: await sample(5, 'global-after.png'),
    }
    assert.ok(samples.globalBefore.red > samples.globalBefore.blue && samples.globalBefore.green > samples.globalBefore.blue)
    assert.ok(samples.firstBeforeBoundary.red > samples.firstBeforeBoundary.green)
    assert.ok(samples.secondAfterBoundary.green > samples.secondAfterBoundary.red)
    assert.ok(samples.secondBeforeBoundary.green > samples.secondBeforeBoundary.blue)
    assert.ok(samples.thirdAfterBoundary.blue > samples.thirdAfterBoundary.red)
    assert.ok(samples.globalAfter.green > samples.globalAfter.red && samples.globalAfter.blue > samples.globalAfter.red)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
