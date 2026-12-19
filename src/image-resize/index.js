import ImageResizeWorker from './worker.js?worker&inline'
import { WORKER_MESSAGE } from './libs/consts.js'
import { checkOptions, checkSource, checkSupport, context2D } from './libs/checks.js'
import { canvasToBlob } from './libs/files.js'

function failure(code, cause)
{
  const error = new Error(cause.message, { cause })
  error.name = code === 'ABORTED' ? 'AbortError' : 'ImageResizeError'
  error.code = code
  return error
}

async function prepare(src)
{
  if (typeof src === 'string' || src instanceof Blob) return src
  if (src instanceof HTMLCanvasElement) return canvasToBlob(src)
  if (src instanceof HTMLImageElement) await src.decode()
  // 호출자 소유의 비트맵과 캔버스는 전송하거나 닫지 않는다.
  return createImageBitmap(src)
}

async function run(src, options, signal)
{
  let worker
  let abort
  try
  {
    return await new Promise((resolve, reject) => {
      abort = () => reject(failure('ABORTED', new Error('Resize aborted.')))
      if (signal?.aborted) return abort()
      signal?.addEventListener('abort', abort, { once: true })
      prepare(src).then(input => {
        const bitmap = input instanceof ImageBitmap ? input : null
        if (signal?.aborted)
        {
          bitmap?.close()
          return
        }
        try
        {
          worker = new ImageResizeWorker()
          worker.onerror = event => reject(failure('WORKER_FAILED', event.error || new Error(event.message || 'Worker failed.')))
          worker.addEventListener('messageerror', () => {
            reject(failure('WORKER_FAILED', new Error('Cannot deserialize worker message.')))
          })
          worker.onmessage = ({ data }) => {
            if (data.key === WORKER_MESSAGE.END) resolve(data.output)
            else reject(failure(data.code || 'WORKER_FAILED', data.error || new Error('Unexpected worker message.')))
          }
          worker.postMessage({ key: WORKER_MESSAGE.START, src: input, options }, bitmap ? [bitmap] : [])
        }
        catch (error)
        {
          bitmap?.close()
          reject(failure('WORKER_FAILED', error))
        }
      }, error => reject(failure('INVALID_SOURCE', error)))
    })
  }
  finally
  {
    signal?.removeEventListener('abort', abort)
    worker?.terminate()
  }
}

/**
 * @param {string|File|Blob|HTMLCanvasElement|HTMLImageElement|ImageBitmap|OffscreenCanvas} src
 * @param {import('../../types.js').Options} [options]
 * @returns {Promise<string|Blob|HTMLCanvasElement>}
 */
export default async function imageResize(src, options)
{
  let code = 'INVALID_OPTIONS'
  try
  {
    const opts = checkOptions(options)
    code = 'UNSUPPORTED'
    checkSupport()
    code = 'INVALID_SOURCE'
    checkSource(src)
    const output = await run(src, opts, options?.signal)
    if (opts.outputType !== 'canvas') return output
    code = 'RESIZE_FAILED'
    try
    {
      const canvas = document.createElement('canvas')
      canvas.width = output.width
      canvas.height = output.height
      context2D(canvas).drawImage(output, 0, 0)
      return canvas
    }
    finally
    {
      output.close()
    }
  }
  catch (error)
  {
    if (typeof error.code === 'string') throw error
    throw failure(code, error)
  }
}
