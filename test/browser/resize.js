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
    const alias = await resizeImage(file, { ...options, format: 'jpeg', outputType: 'blob' })
    const blob = await resizeImage(file, { ...options, format: 'png', outputType: 'blob' })
    const bitmap = await createImageBitmap(blob)
    const mimeOutputs = []
    for (const format of ['image/jpeg', 'image/png', 'image/webp'])
    {
      const encoded = await resizeImage(file, { format, width: '', height: '4', reSample: '', outputType: 'blob' })
      const decoded = await createImageBitmap(encoded)
      mimeOutputs.push([encoded.type, decoded.width, decoded.height])
      decoded.close()
    }
    const pixels = []
    for (const reSample of [0, 1])
    {
      const canvas = await resizeImage(src, { ...options, reSample, outputType: 'canvas' })
      if (!(canvas instanceof HTMLCanvasElement)) throw Error('Expected canvas')
      pixels.push([...canvas.getContext('2d').getImageData(0, 0, 1, 2).data])
    }
    const sharp = await resizeImage(src, { width: 16, reSample: 0, sharpen: 1, outputType: 'canvas' })
    const same = await resizeImage(file, {
      width: 16, reSample: 4, outputType: 'canvas', bgColor: '#ff0000', sharpen: 1,
    })
    const sameCtx = same.getContext('2d')
    return {
      background: [...sameCtx.getImageData(4, 6, 1, 1).data],
      sameSharp: sameCtx.getImageData(1, 1, 1, 1).data[0],
      jpeg: alias.type === 'image/jpeg' && uri.startsWith('data:image/jpeg;base64,'),
      png: blob instanceof Blob && blob.type === 'image/png',
      mimeOutputs,
      size: [bitmap.width, bitmap.height],
      pixels,
      sharpened: sharp.getContext('2d').getImageData(1, 1, 1, 1).data[0],
    }
  })
  assert.ok(workers.length > 0)
  assert.ok(results.jpeg && results.png)
  assert.deepEqual(results.size, [4, 2])
  assert.deepEqual(results.mimeOutputs, [
    ['image/jpeg', 8, 4], ['image/png', 8, 4], ['image/webp', 8, 4],
  ])
  assert.deepEqual(results.pixels, [
    [100, 100, 100, 255, 0, 0, 0, 0],
    [50, 50, 50, 255, 0, 0, 0, 0],
  ])
  assert.equal(results.sharpened, 200)
  assert.equal(results.sameSharp, 200)
  assert.deepEqual(results.background, [255, 0, 0, 255])

  await verifyFailures(page)
  await verifyExtensions(page)
}

async function verifyFailures(page)
{
  const cases = {
    corrupt: /decode image/,
    network: /fetch/i,
    http: /HTTP 404/,
    invalid: /width/,
    source: /Invalid image data/,
    unsupported: /createImageBitmap/,
    noWorker: /Worker/,
    noCanvas: /OffscreenCanvas/,
    encoding: /encoding failed/,
    size: /canvas size/,
    worker: /worker failed/i,
    message: /deserialize/,
    aborted: /aborted/,
    preAborted: /aborted/,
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
      if (scenario === 'size') options.width = 40000
      if (scenario === 'encoding') src.toBlob = callback => callback(null)

      const controller = new AbortController()
      options.signal = controller.signal
      if (scenario === 'preAborted') controller.abort()
      const originalWorker = Worker
      const originalDecode = createImageBitmap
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
          super.postMessage(...args)
          if (scenario === 'aborted') controller.abort()
        }
        terminate() {
          terminated++
          super.terminate()
        }
      }
      if (scenario === 'noWorker') window.Worker = undefined
      if (scenario === 'noCanvas') window.OffscreenCanvas = undefined
      if (scenario === 'unsupported') window.createImageBitmap = undefined
      try
      {
        let code
        const status = await Promise.race([
          resizeImage(inputs[scenario] ?? src, options).then(() => 'resolved', error => {
            code = error.code
            return error.message
          }),
          new Promise(resolve => setTimeout(() => resolve('timeout'), 5000)),
        ])
        return { status, created, terminated, code }
      }
      finally
      {
        window.Worker = originalWorker
        window.createImageBitmap = originalDecode
        window.OffscreenCanvas = originalCanvas
      }
    }, scenario)
    assert.match(result.status, expected, scenario + ' ' + result.status)
    const codes = {
      corrupt: 'DECODE_FAILED', network: 'FETCH_FAILED', http: 'FETCH_FAILED', invalid: 'INVALID_OPTIONS',
      source: 'INVALID_SOURCE', unsupported: 'UNSUPPORTED', encoding: 'INVALID_SOURCE', size: 'RESIZE_FAILED',
      noWorker: 'UNSUPPORTED', noCanvas: 'UNSUPPORTED',
      worker: 'WORKER_FAILED', message: 'WORKER_FAILED', aborted: 'ABORTED', preAborted: 'ABORTED',
    }
    assert.equal(result.code, codes[scenario], scenario)
    const count = ['source', 'invalid', 'unsupported', 'noWorker', 'noCanvas', 'encoding', 'preAborted'].includes(scenario) ? 0 : 1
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
  const NativeWorker = Worker
  const idle = []
  let reuse = false
  window.Worker = class extends NativeWorker {
    constructor(...args) {
      if (reuse && idle.length) return idle.pop()
      super(...args)
      this.addEventListener('message', ({ data }) => {
        if (data.canvasBytes) sizes.push(data.canvasBytes)
      })
    }
    terminate() {
      if (reuse) idle.push(this)
      else super.terminate()
    }
  }
  const rows = []
  for (const [width, reSample, sharpen, batch, pool] of [
    [256, 0], [256, 1], [256, 2], [256, 4], [1024, 0, 1],
    [256, 2, 0, 4], [256, 2, 0, 1, true], [256, 2, 0, 4, true],
  ])
  {
    reuse = !!pool
    const times = []
    let canvas
    const count = batch || 1
    const options = { width, reSample, sharpen, outputType: 'canvas' }
    for (let i = 0; i < 12; i++)
    {
      sizes.length = 0
      const start = performance.now()
      const outputs = await Promise.all(Array.from({ length: count }, () => resizeImage(blob, options)))
      if (i) times.push(performance.now() - start)
      canvas = outputs[0]
    }
    const data = canvas.getContext('2d').getImageData(0, 0, width, width).data
    let error = 0
    for (let i = 0; i < data.length; i += 4)
    {
      const expected = width === 256 ? 127.5 : [0, 255, 255, 0][(i / 4) % 4]
      error += Math.abs(data[i] - expected)
    }
    rows.push({
      width, reSample, sharpen: sharpen || 0, count, reuse,
      medianMs: +times.sort((a, b) => a - b)[5].toFixed(2),
      canvasMiB: sizes.reduce((a, b) => a + b, 0) / count / 2 ** 20,
      error: error / (width * width),
    })
  }
  reuse = false
  for (const worker of idle) worker.terminate()
  return rows
}

async function verifyExtensions(page)
{
  const results = await page.evaluate(async () => {
    const src = new OffscreenCanvas(8, 4)
    const ctx = src.getContext('2d')
    ctx.fillStyle = 'red'
    ctx.fillRect(0, 0, 8, 4)
    ctx.fillStyle = 'blue'
    ctx.fillRect(2, 0, 4, 4)
    const bitmap = await createImageBitmap(src)
    const img = new Image()
    img.src = URL.createObjectURL(await src.convertToBlob())
    const options = { width: 4, height: 4, outputType: 'canvas', resample: 0 }
    const results = []
    for (const input of [src, bitmap, img])
    {
      for (const fit of ['contain', 'cover', 'fill'])
      {
        const canvas = await resizeImage(input, { ...options, fit })
        const pixel = canvas.getContext('2d').getImageData(0, 0, 1, 1).data
        results.push([canvas.width, canvas.height, pixel[2]])
      }
    }
    const crop = { x: 6, y: 1, width: 2, height: 2 }
    const output = await resizeImage(bitmap, { ...options, crop, withoutEnlargement: true })
    results.push([output.width, output.height, output.getContext('2d').getImageData(0, 0, 1, 1).data[0]])
    results.push([bitmap.width, src.width])
    results.push(await resizeImage(src, { crop: { ...crop, x: 7 } }).catch(error => error.code))
    bitmap.close()
    URL.revokeObjectURL(img.src)
    return results
  })
  const expected = [[4, 2, 0], [4, 4, 255], [4, 4, 0]]
  assert.deepEqual(results, [...expected, ...expected, ...expected, [2, 2, 255], [8, 8], 'RESIZE_FAILED'])
}
