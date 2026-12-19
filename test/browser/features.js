import assert from 'node:assert/strict'

export async function verifyFeatures(page)
{
  const result = await page.evaluate(async () => {
    const { resizeImage } = window
    const src = document.createElement('canvas')
    src.width = 64
    src.height = 32
    const ctx = src.getContext('2d')
    ctx.fillStyle = 'red'
    ctx.fillRect(0, 0, 32, 32)
    ctx.fillStyle = 'blue'
    ctx.fillRect(32, 0, 32, 32)
    const toBlob = type => new Promise(resolve => src.toBlob(resolve, type))
    const png = await toBlob('image/png')
    const jpeg = await toBlob('image/jpeg')
    // JPEG SOI 뒤에 Orientation=6 (시계 방향 90도)인 EXIF APP1을 삽입한다.
    const app1 = new Uint8Array([
      255, 225, 0, 34, 69, 120, 105, 102, 0, 0,
      73, 73, 42, 0, 8, 0, 0, 0, 1, 0,
      18, 1, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0,
    ])
    const oriented = new Blob([jpeg.slice(0, 2), app1, jpeg.slice(2)], { type: 'image/jpeg' })
    const meta = await resizeImage.metadata(oriented)
    const opts = { width: 0, outputType: 'canvas' }
    const pixels = canvas => {
      const c = canvas.getContext('2d')
      const red = (x, y) => c.getImageData(x, y, 1, 1).data[0] > 128
      return [canvas.width, canvas.height, red(4, 4), red(canvas.width - 5, canvas.height - 5)]
    }
    const rotations = []
    for (const transform of [{ rotate: 90 }, { rotate: 180 }, { rotate: 270 }, { flipX: true }, { rotate: 90, flipY: true }])
    {
      rotations.push(pixels(await resizeImage(png, { ...opts, ...transform })))
    }
    const progress = []
    const batch = await resizeImage.batch([png, oriented], {
      width: 0, format: 'original', outputType: 'blob', onProgress: value => progress.push(value),
    })
    const exif = []
    for (let orientation = 1; orientation <= 8; orientation++)
    {
      app1[28] = orientation
      const sample = new Blob([jpeg.slice(0, 2), app1, jpeg.slice(2)], { type: 'image/jpeg' })
      exif.push(pixels(await resizeImage(sample, opts)))
    }
    const rendered = await resizeImage.metadata(src)
    const nativeWorker = Worker
    const nativeCanvas = OffscreenCanvas
    let fallback
    try
    {
      window.Worker = undefined
      window.OffscreenCanvas = undefined
      fallback = pixels(await resizeImage(png, { ...opts, rotate: 90 }))
    }
    finally
    {
      window.Worker = nativeWorker
      window.OffscreenCanvas = nativeCanvas
    }

    const noisy = ctx.createImageData(64, 32)
    for (let i = 0; i < noisy.data.length; i += 4)
    {
      noisy.data[i] = (i * 31) % 256
      noisy.data[i + 1] = (i * 13) % 251
      noisy.data[i + 3] = 255
    }
    ctx.putImageData(noisy, 0, 0)
    const options = { width: 64, quality: 1, outputType: 'blob' }
    const full = await resizeImage(src, options)
    const maxBytes = Math.floor(full.size * .7)
    const small = await resizeImage(src, { ...options, maxBytes })
    const failed = await resizeImage(src, { ...options, maxBytes: 1 }).catch(error => error.code)
    return {
      meta, rendered, bytes: oriented.size, rotations, exif, fallback, progress, failed, maxBytes,
      small: small.size, types: batch.map(file => file.type),
    }
  })
  assert.deepEqual(result.meta, { width: 32, height: 64, type: 'image/jpeg', size: result.bytes })
  assert.deepEqual(result.rotations, [
    [32, 64, true, false], [64, 32, false, true], [32, 64, false, true],
    [64, 32, false, true], [32, 64, false, true],
  ])
  assert.deepEqual(result.rendered, { width: 64, height: 32, type: null, size: null })
  assert.deepEqual(result.exif, [
    [64, 32, true, false], [64, 32, false, true], [64, 32, false, true], [64, 32, true, false],
    [32, 64, true, false], [32, 64, true, false], [32, 64, false, true], [32, 64, false, true],
  ])
  assert.deepEqual(result.fallback, result.rotations[0])
  assert.deepEqual(result.types, ['image/png', 'image/jpeg'])
  assert.deepEqual(result.progress, [0, .15, .35, .5, .5, .65, .85, 1])
  assert.ok(result.small > 0 && result.small <= result.maxBytes)
  assert.equal(result.failed, 'SIZE_LIMIT')
}
