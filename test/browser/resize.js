import assert from 'node:assert/strict'

export async function verify(page)
{
  const workers = []
  page.on('worker', worker => workers.push(worker.url()))
  const results = await page.evaluate(async () => {
    const src = document.createElement('canvas')
    src.width = 16
    src.height = 8
    const ctx = src.getContext('2d')
    // 4픽셀마다 [0, 100, 100, 0]을 반복한다. 아래쪽 절반은 투명하다.
    ctx.fillRect(0, 0, 16, 4)
    ctx.fillStyle = 'rgb(100,100,100)'
    for (let x = 1; x < 16; x += 4) ctx.fillRect(x, 0, 2, 4)
    const file = new File([await new Promise(resolve => src.toBlob(resolve))], 'test.png', { type: 'image/png' })
    const options = { width: 4, reSample: 1 }
    const uri = await resizeImage(file, options)
    const blob = await resizeImage(file, { ...options, format: 'png', outputType: 'blob' })
    const bitmap = await createImageBitmap(blob)
    const pixels = []
    for (const reSample of [0, 1])
    {
      const canvas = await resizeImage(src, { ...options, reSample, outputType: 'canvas' })
      if (!(canvas instanceof HTMLCanvasElement)) throw Error('Expected canvas')
      pixels.push([...canvas.getContext('2d').getImageData(0, 0, 1, 2).data])
    }
    const sharp = await resizeImage(src, { width: 16, reSample: 0, sharpen: 1, outputType: 'canvas' })
    return {
      jpeg: uri.startsWith('data:image/jpeg;base64,'),
      png: blob instanceof Blob && blob.type === 'image/png',
      size: [bitmap.width, bitmap.height],
      pixels,
      sharpened: sharp.getContext('2d').getImageData(1, 1, 1, 1).data[0],
    }
  })
  assert.ok(workers.length > 0)
  assert.ok(results.jpeg && results.png)
  assert.deepEqual(results.size, [4, 2])
  assert.deepEqual(results.pixels, [
    [100, 100, 100, 255, 0, 0, 0, 0],
    [50, 50, 50, 255, 0, 0, 0, 0],
  ])
  assert.equal(results.sharpened, 200)

  await verifyFailures(page)
}

async function verifyFailures(page)
{
  const cases = {
    corrupt: /decode image/,
    network: /fetch/i,
    http: /HTTP 404/,
    invalid: /width/,
    source: /Invalid image data/,
    unsupported: /OffscreenCanvas/,
    encoding: /encoding failed/,
    size: /canvas size/,
    allocation: /allocation failed/,
    worker: /worker failed/i,
    message: /deserialize/,
    success: /^resolved$/,
  }
  for (const [scenario, expected] of Object.entries(cases))
  {
    const result = await page.evaluate(async scenario => {
      const src = document.createElement('canvas')
      src.width = 16
      src.height = 8
      const inputs = {
        corrupt: new Blob(['bad'], { type: 'image/png' }),
        network: 'http://localhost/missing.png',
        http: 'http://localhost/404.png',
        source: {},
      }
      const options = { width: 8, reSample: 1, outputType: 'canvas' }
      if (scenario === 'invalid') options.width = 'bad'
      if (scenario === 'size') options.width = 20000
      if (scenario === 'encoding') src.toBlob = callback => callback(null)

      const originalWorker = Worker
      const originalCanvas = OffscreenCanvas
      let created = 0
      let terminated = 0
      window.Worker = class extends originalWorker {
        constructor(...args) {
          super(...args)
          created++
        }
        postMessage(...args) {
          if (scenario === 'worker') return this.dispatchEvent(new ErrorEvent('error', { message: 'Worker failed' }))
          if (scenario === 'message') return this.dispatchEvent(new MessageEvent('messageerror'))
          return super.postMessage(...args)
        }
        terminate() {
          terminated++
          super.terminate()
        }
      }
      if (scenario === 'unsupported') window.OffscreenCanvas = undefined
      if (scenario === 'allocation')
      {
        window.OffscreenCanvas = class extends originalCanvas {
          constructor(width, height) {
            if (width === 8) throw new Error('allocation failed')
            super(width, height)
          }
        }
      }
      try
      {
        const status = await Promise.race([
          resizeImage(inputs[scenario] ?? src, options).then(() => 'resolved', error => error.message),
          new Promise(resolve => setTimeout(() => resolve('timeout'), 5000)),
        ])
        return { status, created, terminated }
      }
      finally
      {
        window.Worker = originalWorker
        window.OffscreenCanvas = originalCanvas
      }
    }, scenario)
    assert.match(result.status, expected, scenario + ' ' + result.status)
    const count = ['source', 'invalid', 'unsupported', 'encoding'].includes(scenario) ? 0 : 1
    assert.equal(result.created, count, scenario)
    assert.equal(result.terminated, count, scenario)
  }
}

export async function benchmark()
{
  const src = document.createElement('canvas')
  src.width = src.height = 1024
  const ctx = src.getContext('2d')
  for (let x = 0; x < src.width; x++)
  {
    ctx.fillStyle = x % 4 === 1 || x % 4 === 2 ? '#fff' : '#000'
    ctx.fillRect(x, 0, 1, src.height)
  }
  const blob = await new Promise(resolve => src.toBlob(resolve))
  const sizes = []
  window.OffscreenCanvas = new Proxy(OffscreenCanvas, {
    construct(target, args) {
      sizes.push(args[0] * args[1] * 4)
      return Reflect.construct(target, args)
    },
  })
  const rows = []
  for (const reSample of [0, 1, 2])
  {
    const times = []
    let canvas
    for (let i = 0; i < 6; i++)
    {
      sizes.length = 0
      const start = performance.now()
      canvas = await resizeImage(blob, { width: 256, reSample, outputType: 'canvas' })
      if (i) times.push(performance.now() - start)
    }
    const data = canvas.getContext('2d').getImageData(0, 0, 256, 256).data
    let error = 0
    for (let i = 0; i < data.length; i += 4) error += Math.abs(data[i] - 127.5)
    rows.push({
      reSample,
      medianMs: times.sort((a, b) => a - b)[2],
      allocatedCanvasMiB: sizes.reduce((a, b) => a + b, 0) / 2 ** 20,
      meanAbsoluteError: error / (256 * 256),
    })
  }
  return rows
}
