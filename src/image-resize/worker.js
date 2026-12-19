import { context2D } from './libs/checks.js'
import { WORKER_MESSAGE, defaultResizeCanvasOptions } from './libs/consts.js'
import { fileReader, base64ToBlob, fetchImageData } from './libs/files.js'
import { getImageSize } from './libs/numbers.js'
import filterSharpen from './libs/filter-sharpen.js'
import { base64, blob } from './libs/output.js'

let messageId = 0
const pendingRequests = new Map()

self.addEventListener('messageerror', () => {
  postMessage({ key: WORKER_MESSAGE.ERROR, error: new Error('Cannot deserialize main thread message.') })
})
onmessage = async function(e)
{
  const { key, id, src, options } = e.data
  try
  {
    if (id !== undefined)
    {
      const resolve = pendingRequests.get(id)
      pendingRequests.delete(id)
      if (resolve) resolve(e.data)
    }
    else
    {
      switch (key)
      {
        case WORKER_MESSAGE.START:
          // 캔버스로 변환한다.
          let canvas = await convertSourceToCanvas(src, options)
          canvas = await resize(canvas, options)
          canvas = await sharpen(canvas, options)
          await output(canvas, options)
          break
        case WORKER_MESSAGE.NEW_CANVAS:
          break
      }
    }
  }
  catch (e)
  {
    postMessage({
      key: WORKER_MESSAGE.ERROR,
      error: e instanceof Error || e instanceof DOMException ? e : new Error(String(e)),
    })
  }
}

/**
 * 메인 쓰레드에 메시지를 비동기 방식으로 보낸다. 이 함수를 활용하면 await을 이용할 수 있게된다.
 * @param {string} key 통신 메시지를 구분하는 값
 * @param {any} params
 */
function sendMessageToMainThread(key, params)
{
  return new Promise(resolve => {
    const id = messageId++
    pendingRequests.set(id, resolve)
    postMessage({ id, key, ...params })
  })
}

/**
 * 소스 데이터를 캔버스로 변환한다.
 * @return
 */
async function convertSourceToCanvas(src, options)
{
  const blob = typeof src === 'string' ? await fetchImageData(src) : base64ToBlob(await fileReader(src))
  if (typeof createImageBitmap !== 'function') throw new Error('Worker lacks createImageBitmap.')
  let bitmap
  try
  {
    bitmap = await createImageBitmap(blob)
  }
  catch (error)
  {
    throw new Error('Cannot decode image: unsupported or damaged data.', { cause: error })
  }
  const canvas = await createCanvas(bitmap.width, bitmap.height, options.bgColor)
  context2D(canvas).drawImage(bitmap, 0, 0)
  return canvas
}

/**
 * 메인쓰레드에 요청하여 캔버스 엘리먼트를 만든다.
 * @return {OffscreenCanvas}
 */
export async function createCanvas(width = 320, height = 240, bgColor = 'transparent')
{
  const res = await sendMessageToMainThread(WORKER_MESSAGE.NEW_CANVAS, {
    width,
    height,
  })
  const canvas = res.canvas
  const ctx = context2D(canvas)
  ctx.fillStyle = bgColor
  ctx.fillRect(0, 0, width, height)
  return canvas
}

/**
 * 캔버스를 리사이즈한다.
 * @param {OffscreenCanvas} canvas
 * @param {object} options
 * @return {OffscreenCanvas}
 */
async function resize(canvas, options)
{
  const size = getImageSize(canvas.width, canvas.height, options.width, options.height)
  const result = await resizeCanvas({
    canvas,
    reSample: options.reSample,
    width: size.width,
    height: size.height,
    cx: 0,
    cy: 0,
    cw: canvas.width,
    ch: canvas.height,
    dx: 0,
    dy: 0,
    dw: size.width,
    dh: size.height,
    bgColor: options.bgColor,
  })
  return result
}

/**
 * resize canvas
 * @param {Object} options
 * @return {Promise<OffscreenCanvas>}
 */
export async function resizeCanvas(options)
{
  options = { ...defaultResizeCanvasOptions, ...options }
  const scale = 2 ** options.reSample
  const canvas = await createCanvas(options.width * scale, options.height * scale, options.bgColor)
  context2D(canvas).drawImage(
    options.canvas, options.cx, options.cy, options.cw, options.ch,
    options.dx * scale, options.dy * scale, options.dw * scale, options.dh * scale,
  )
  return downsample(options, options.reSample, canvas)
}

async function downsample(options, count, parent)
{
  if (!count) return parent
  const scale = 2 ** (count - 1)
  const canvas = await createCanvas(options.width * scale, options.height * scale, options.bgColor)
  context2D(canvas).drawImage(parent, 0, 0, parent.width * .5, parent.height * .5)
  return downsample(options, count - 1, canvas)
}

/**
 * sharpen
 * @param {OffscreenCanvas} canvas
 * @param {object} options
 */
async function sharpen(canvas, options)
{
  const amount = (!isNaN(options?.sharpen)) ? options.sharpen : 0
  if (amount <= 0) return canvas
  const newCanvas = await createCanvas(canvas.width, canvas.height, options.bgColor)
  return filterSharpen(canvas, amount, newCanvas)
}

/**
 * Output data
 * @param {OffscreenCanvas} canvas
 * @param {object} options
 * @return {Promise}
 */
async function output(canvas, options)
{
  context2D(canvas)
  let res
  switch (options.outputType)
  {
    case 'base64':
      res = await base64(canvas, options.format, options.quality)
      postMessage({
        key: WORKER_MESSAGE.END,
        output: res,
      })
      break
    case 'blob':
      res = await blob(canvas, options.format, options.quality)
      postMessage({
        key: WORKER_MESSAGE.END,
        output: res,
      })
      break
    case 'canvas':
    default:
      const bitmap = canvas.transferToImageBitmap()
      postMessage({
        key: WORKER_MESSAGE.END,
        output: bitmap,
      }, [ bitmap ])
      break
  }
}
