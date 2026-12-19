import { context2D } from './checks.js'
import { fileReader } from './files.js'

/**
 * @param {OffscreenCanvas} canvas
 * @param {{ outputType: 'canvas'|'blob'|'base64', format: 'png'|'jpg'|'jpeg'|'webp', quality: number }} options
 * @returns {Promise<ImageBitmap|Blob|string>}
 */
export async function encode(canvas, { outputType, format, quality })
{
  context2D(canvas)
  if (outputType === 'canvas') return canvas.transferToImageBitmap()
  const type = format === 'jpg' ? 'image/jpeg' : `image/${format}`
  const blob = await canvas.convertToBlob({ type, quality })
  if (blob.type !== type)
  {
    throw Object.assign(new Error(`Encoder unavailable: ${type}`), { code: 'UNSUPPORTED' })
  }
  return outputType === 'blob' ? blob : fileReader(blob)
}
