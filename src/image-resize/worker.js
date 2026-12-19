import { WORKER_MESSAGE } from './libs/consts.js'
import { decode, fetchImageData } from './libs/files.js'
import { resize } from './libs/canvas.js'
import filterSharpen from './libs/filter-sharpen.js'
import { encode } from './libs/output.js'

self.addEventListener('messageerror', () => {
  postMessage({ key: WORKER_MESSAGE.ERROR, error: new Error('Cannot deserialize main thread message.') })
})

self.onmessage = async ({ data }) => {
  let canvas
  let code = 'FETCH_FAILED'
  try
  {
    const { src, options } = data
    const input = typeof src === 'string' ? await fetchImageData(src) : src
    code = 'DECODE_FAILED'
    const bitmap = input instanceof ImageBitmap ? input : await decode(input)
    code = 'RESIZE_FAILED'
    canvas = resize(bitmap, options)
    if (options.sharpen > 0) filterSharpen(canvas, options.sharpen)
    code = 'ENCODE_FAILED'
    const output = await encode(canvas, options)
    const transfer = options.outputType === 'canvas' ? [output] : []
    try
    {
      postMessage({ key: WORKER_MESSAGE.END, output }, transfer)
    }
    catch (error)
    {
      transfer[0]?.close()
      throw error
    }
  }
  catch (error)
  {
    postMessage({
      key: WORKER_MESSAGE.ERROR,
      code: error?.code === 'UNSUPPORTED' ? 'UNSUPPORTED' : code,
      error: error instanceof Error || error instanceof DOMException ? error : new Error(String(error)),
    })
  }
  finally
  {
    if (canvas) canvas.width = 0
  }
}
