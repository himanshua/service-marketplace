import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import sharp from 'sharp'
import { getFfmpegPath, probeMediaDuration, renderVisualTimelineVideo } from '../lib/aiVideo.js'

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
