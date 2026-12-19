import { WORKER_MESSAGE } from './libs/consts.js'
import { processImage } from './libs/process.js'

self.addEventListener('messageerror', () => {
  postMessage({ key: WORKER_MESSAGE.ERROR, error: new Error('Cannot deserialize main thread message.') })
})

self.onmessage = async ({ data }) => {
  const { src, options } = data
  const report = value => {
    if (options.progress) postMessage({ key: WORKER_MESSAGE.PROGRESS, value })
  }
  try
  {
    const output = await processImage(src, options, report)
    const transfer = output instanceof ImageBitmap ? [output] : []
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
    postMessage({ key: WORKER_MESSAGE.ERROR, code: error.code, error })
  }
}
