import { context2D } from './libs/checks.js'
import { WORKER_MESSAGE } from './libs/consts.js'
import { fetchImageData } from './libs/files.js'
import { resize } from './libs/canvas.js'
import filterSharpen from './libs/filter-sharpen.js'
import { base64, blob } from './libs/output.js'

self.addEventListener('messageerror', () => {
  postMessage({ key: WORKER_MESSAGE.ERROR, error: new Error('Cannot deserialize main thread message.') })
})

self.onmessage = async ({ data }) => {
  let canvas
  try
  {
    const { src, options } = data
    const input = typeof src === 'string' ? await fetchImageData(src) : src
    const bitmap = await decode(input)
    canvas = resize(bitmap, options)
    if (options.sharpen > 0) filterSharpen(canvas, options.sharpen)
    await output(canvas, options)
  }
  catch (error)
  {
    postMessage({
      key: WORKER_MESSAGE.ERROR,
      error: error instanceof Error || error instanceof DOMException ? error : new Error(String(error)),
    })
  }
  finally
  {
    if (canvas) canvas.width = 0
  }
}

async function decode(input)
{
  if (typeof createImageBitmap !== 'function') throw new Error('Worker lacks createImageBitmap.')
  try
  {
    return await createImageBitmap(input)
  }
  catch (error)
  {
    throw new Error('Cannot decode image: unsupported or damaged data.', { cause: error })
  }
}

async function output(canvas, options)
{
  context2D(canvas)
  if (options.outputType === 'canvas')
  {
    const bitmap = canvas.transferToImageBitmap()
    try
    {
      postMessage({ key: WORKER_MESSAGE.END, output: bitmap }, [bitmap])
    }
    catch (error)
    {
      bitmap.close()
      throw error
    }
    return
  }
  const encode = options.outputType === 'blob' ? blob : base64
  const result = await encode(canvas, options.format, options.quality)
  postMessage({ key: WORKER_MESSAGE.END, output: result })
}
