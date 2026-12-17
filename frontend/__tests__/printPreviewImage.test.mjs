import test from 'node:test'
import assert from 'node:assert/strict'
import { watchPrintPreviewImage } from '../lib/printPreviewImage.js'

function image(complete, naturalWidth) {
  const listeners = new Map()
  return {
    complete, naturalWidth, listeners,
    addEventListener(type, handler) { listeners.set(type, handler) },
    removeEventListener(type, handler) { if (listeners.get(type) === handler) listeners.delete(type) },
  }
}

test('a failed cached image reports an error instead of drawing a broken image', () => {
  const source = image(true, 0)
  const calls = []
  const cleanup = watchPrintPreviewImage(source, () => calls.push('draw'), () => calls.push('error'))
  assert.deepEqual(calls, ['error'])
  cleanup()
  assert.equal(source.listeners.size, 0)
})

test('a loaded image draws and a later loading failure is reported', () => {
  const source = image(false, 0)
  const calls = []
  const cleanup = watchPrintPreviewImage(source, () => calls.push('draw'), () => calls.push('error'))
  assert.deepEqual(calls, [])
  source.listeners.get('load')()
  source.listeners.get('error')()
  assert.deepEqual(calls, ['draw', 'error'])
  cleanup()
})
