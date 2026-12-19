import { WORKER_MESSAGE } from './libs/consts.js'
import { decode } from './libs/files.js'
import { resize } from './libs/canvas.js'
import filterSharpen from './libs/filter-sharpen.js'
import { encode } from './libs/output.js'

self.addEventListener('messageerror', () => {
  postMessage({ key: WORKER_MESSAGE.ERROR, error: new Error('Cannot deserialize main thread message.') })
})

self.onmessage = async ({ data }) => {
  let canvas
  try
  {
    const { src, options } = data
    canvas = resize(await decode(src), options)
    if (options.sharpen > 0) filterSharpen(canvas, options.sharpen)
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
      error: error instanceof Error || error instanceof DOMException ? error : new Error(String(error)),
    })
  }
  finally
  {
    if (canvas) canvas.width = 0
  }
}
