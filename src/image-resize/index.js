import ImageResizeWorker from './worker.js?worker&inline'
import { WORKER_MESSAGE } from './libs/consts.js'
import { checkOptions, checkSource, checkSupport, checkCanvasSize, context2D } from './libs/checks.js'
import { canvasToBlob } from './libs/files.js'

/**
 * resize
 * 한번에 리사이즈 실행하는 함수
 * @param {string|File|Blob|HTMLCanvasElement} src
 * @param {object} options
 * @param {number} [options.width]
 * @param {number} [options.height]
 * @param {'png'|'jpg'|'webp'} [options.format]
 * @param {'base64'|'canvas'|'blob'} [options.outputType]
 * @param {number} [options.quality]
 * @param {number} [options.reSample]
 * @param {number} [options.sharpen]
 * @param {string} [options.bgColor]
 * @return {Promise<any>}
 */
async function imageResize(src, options)
{
  const opts = checkOptions(options)
  checkSupport()
  checkSource(src)
  if (src instanceof HTMLCanvasElement) src = await canvasToBlob(src)

  const worker = new ImageResizeWorker()
  try
  {
    const output = await new Promise((resolve, reject) => {
      worker.onerror = event => reject(event.error || new Error(event.message || 'Worker failed.'))
      worker.addEventListener('messageerror', () => reject(new Error('Cannot deserialize worker message.')))
      worker.onmessage = ({ data }) => {
        try
        {
          const { key, id, width, height } = data
          switch (key)
          {
            case WORKER_MESSAGE.END:
              resolve(data.output)
              break
            case WORKER_MESSAGE.ERROR:
              reject(data.error)
              break
            case WORKER_MESSAGE.NEW_CANVAS:
              checkCanvasSize(width, height)
              const canvas = new OffscreenCanvas(width, height)
              worker.postMessage({ id, key, canvas }, [canvas])
              break
            default:
              throw new Error('Unexpected worker message.')
          }
        }
        catch (error)
        {
          reject(error)
        }
      }
      worker.postMessage({ key: WORKER_MESSAGE.START, src, options: opts })
    })
    if (opts.outputType !== 'canvas') return output
    const canvas = document.createElement('canvas')
    canvas.width = output.width
    canvas.height = output.height
    const ctx = context2D(canvas)
    ctx.fillStyle = opts.bgColor
    ctx.fillRect(0, 0, output.width, output.height)
    ctx.drawImage(output, 0, 0)
    return canvas
  }
  finally
  {
    worker.terminate()
  }
}

export default imageResize
