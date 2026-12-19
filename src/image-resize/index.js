import ImageResizeWorker from './worker.js?worker&inline'
import { WORKER_MESSAGE } from './libs/consts.js'
import { checkOptions, checkSource, checkSupport, context2D } from './libs/checks.js'
import { processImage } from './libs/process.js'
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

async function run(src, options, { signal, onProgress, avifEncoder })
{
  let worker
  let abort
  try
  {
    return await new Promise((resolve, reject) => {
      abort = () => reject(failure('ABORTED', new Error('Resize aborted.')))
      if (signal?.aborted) return abort()
      signal?.addEventListener('abort', abort, { once: true })
      const report = value => {
        if (!signal?.aborted) onProgress?.(value)
      }
      report(0)
      if (signal?.aborted) return
      prepare(src).then(input => {
        const bitmap = input instanceof ImageBitmap ? input : null
        if (signal?.aborted)
        {
          bitmap?.close()
          return
        }
        try
        {
          const customCodec = avifEncoder && ['avif', 'original'].includes(options.format)
          if (!customCodec && typeof Worker === 'function' && typeof OffscreenCanvas === 'function')
          {
            try
            {
              worker = new ImageResizeWorker()
            }
            catch
            {
              // 보안 정책 등으로 워커 생성이 거부되면 현재 스레드에서 처리한다.
            }
          }
          if (!worker)
          {
            processImage(input, options, report, signal, avifEncoder).then(output => {
              if (signal?.aborted) output.close?.()
              else resolve(output)
            }, error => reject(failure(error.code, error)))
            return
          }
          options.progress = !!onProgress
          worker.onerror = event => reject(failure('WORKER_FAILED', event.error || new Error(event.message || 'Worker failed.')))
          worker.addEventListener('messageerror', () => {
            reject(failure('WORKER_FAILED', new Error('Cannot deserialize worker message.')))
          })
          worker.onmessage = ({ data }) => {
            if (data.key === WORKER_MESSAGE.PROGRESS)
            {
              try
              {
                report(data.value)
              }
              catch (error)
              {
                reject(failure('INVALID_OPTIONS', error))
              }
            }
            else if (data.key === WORKER_MESSAGE.END) resolve(data.output)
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
function imageResize(src, options)
{
  return execute(src, options, false)
}

async function execute(src, options = {}, metadata)
{
  let code = 'INVALID_OPTIONS'
  try
  {
    const opts = checkOptions(options)
    code = 'UNSUPPORTED'
    checkSupport()
    code = 'INVALID_SOURCE'
    checkSource(src)
    opts.metadata = metadata
    opts.rendered = typeof src !== 'string' && !(src instanceof Blob)
    const output = await run(src, opts, options)
    if (metadata || opts.outputType !== 'canvas')
    {
      options.onProgress?.(1)
      return output
    }
    code = 'RESIZE_FAILED'
    try
    {
      const canvas = document.createElement('canvas')
      canvas.width = output.width
      canvas.height = output.height
      context2D(canvas).drawImage(output, 0, 0)
      options.onProgress?.(1)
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

imageResize.metadata = (src, options) => execute(src, options, true)

// 순차 처리해 여러 원본의 픽셀 버퍼가 동시에 메모리에 올라가지 않도록 한다.
imageResize.batch = async (sources, options = {}) => {
  if (!Array.isArray(sources)) throw failure('INVALID_SOURCE', new TypeError('Expected an array.'))
  if (options?.onProgress !== undefined && typeof options.onProgress !== 'function')
  {
    throw failure('INVALID_OPTIONS', new TypeError('Invalid onProgress.'))
  }
  const results = []
  for (const [index, source] of sources.entries())
  {
    const onProgress = options.onProgress
      ? value => options.onProgress((index + value) / sources.length)
      : undefined
    results.push(await imageResize(source, { ...options, onProgress }))
  }
  return results
}

export default imageResize
