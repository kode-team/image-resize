import assert from 'node:assert/strict'

export async function verifyRegressions(page)
{
  const result = await page.evaluate(async () => {
    const src = document.createElement('canvas')
    src.width = src.height = 22
    const ctx = src.getContext('2d')
    const run = options => window.resizeImage(src, { width: 0, outputType: 'canvas', ...options })
    const pixels = canvas => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
    ctx.fillStyle = 'rgba(255,0,0,.5)'
    ctx.fillRect(0, 0, 22, 22)
    ctx.clearRect(0, 0, 3, 3)
    const alpha = canvas => pixels(canvas).filter((_, i) => i % 4 === 3)
    const original = alpha(src)
    const preserved = []
    for (const sharpen of [.5, 1])
    {
      preserved.push(alpha(await run({ sharpen })).every((value, i) => value === original[i]))
    }
    const square = await run({ width: 15 })
    ctx.fillStyle = 'blue'
    ctx.fillRect(0, 0, 22, 22)
    ctx.fillStyle = 'red'
    ctx.fillRect(8, 8, 6, 6)
    const crop = await run({ width: 60, crop: { x: 8, y: 8, width: 6, height: 6 } })
    const clean = pixels(crop).every((value, i) => value === [255, 0, 0, 255][i % 4])
    return { clean, preserved, size: [square.width, square.height] }
  })
  assert.deepEqual(result, { clean: true, preserved: [true, true], size: [15, 15] })
}
