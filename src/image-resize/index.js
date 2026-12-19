import ImageResizeWorker from './worker.js?worker&inline'
import { WORKER_MESSAGE } from './libs/consts.js'
import { checkOptions, checkSource, checkSupport, context2D } from './libs/checks.js'
import { canvasToBlob } from './libs/files.js'

/**
 * resize
 * 한번에 리사이즈 실행하는 함수
 * @param {string|File|Blob|HTMLCanvasElement} src
 * @param {object} [options]
 * @param {number} [options.width]
 * @param {number} [options.height]
 * @param {'png'|'jpg'|'jpeg'|'webp'} [options.format]
 * @param {'base64'|'canvas'|'blob'} [options.outputType]
 * @param {number} [options.quality]
 * @param {number} [options.reSample]
 * @param {number} [options.sharpen]
 * @param {string} [options.bgColor]
 * @return {Promise<string|Blob|HTMLCanvasElement>}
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
        if (data.key === WORKER_MESSAGE.END) resolve(data.output)
        else if (data.key === WORKER_MESSAGE.ERROR) reject(data.error)
        else reject(new Error('Unexpected worker message.'))
      }
      worker.postMessage({ key: WORKER_MESSAGE.START, src, options: opts })
    })
    if (opts.outputType !== 'canvas') return output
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
  finally
  {
    worker.terminate()
  }
}

export default imageResize
