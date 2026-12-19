import assert from 'node:assert/strict'

export async function verifyOrientation(page)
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
    const jpeg = await toBlob('image/jpeg')
    // JPEG SOI 뒤에 Orientation=6 (시계 방향 90도)인 EXIF APP1을 삽입한다.
    const app1 = new Uint8Array([
      255, 225, 0, 34, 69, 120, 105, 102, 0, 0,
      73, 73, 42, 0, 8, 0, 0, 0, 1, 0,
      18, 1, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0,
    ])
    const opts = { width: 0, outputType: 'canvas' }
    const pixels = canvas => {
      const c = canvas.getContext('2d')
      const red = (x, y) => c.getImageData(x, y, 1, 1).data[0] > 128
      return [canvas.width, canvas.height, red(4, 4), red(canvas.width - 5, canvas.height - 5)]
    }
    const exif = []
    for (let orientation = 1; orientation <= 8; orientation++)
    {
      app1[28] = orientation
      const sample = new Blob([jpeg.slice(0, 2), app1, jpeg.slice(2)], { type: 'image/jpeg' })
      exif.push(pixels(await resizeImage(sample, opts)))
    }
    return exif
  })
  assert.deepEqual(result, [
    [64, 32, true, false], [64, 32, false, true], [64, 32, false, true], [64, 32, true, false],
    [32, 64, true, false], [32, 64, true, false], [32, 64, false, true], [32, 64, false, true],
  ])
}
