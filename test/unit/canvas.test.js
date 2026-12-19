import { expect, test } from 'bun:test'
import { resize } from '../../src/image-resize/libs/canvas.js'

test('중간 캔버스 할당 실패 시 입력과 직전 캔버스를 해제한다', () => {
  const original = globalThis.OffscreenCanvas
  const canvases = []
  let closed = 0
  const bitmap = { width: 16, height: 16, close: () => closed++ }
  globalThis.OffscreenCanvas = class {
    constructor(width) {
      if (width === 4) throw new Error('allocation failed')
      this.width = width
      canvases.push(this)
    }
    getContext() {
      return { canvas: this, drawImage() {} }
    }
  }
  try
  {
    expect(() => resize(bitmap, { width: 4, resample: 4 })).toThrow('allocation failed')
    expect(closed).toBe(1)
    expect(canvases).toHaveLength(1)
    expect(canvases[0].width).toBe(0)
  }
  finally
  {
    if (original) globalThis.OffscreenCanvas = original
    else delete globalThis.OffscreenCanvas
  }
})
