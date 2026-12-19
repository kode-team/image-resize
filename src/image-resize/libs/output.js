import { context2D } from './checks.js'
import { canvasToBlob, fileReader } from './files.js'

const SEARCH_STEPS = 8

async function compress(write, type, { maxBytes, quality })
{
  const first = await write(quality)
  if (!maxBytes || first.size <= maxBytes) return first
  if (type !== 'image/png' && quality > 0)
  {
    let low = 0
    let high = quality
    let best = await write(low)
    for (let i = 0; i < SEARCH_STEPS; i++)
    {
      const mid = (low + high) / 2
      const candidate = await write(mid)
      if (candidate.size <= maxBytes)
      {
        low = mid
        best = candidate
      }
      else high = mid
    }
    if (best.size <= maxBytes) return best
  }
  throw Object.assign(new RangeError('Cannot reach maxBytes at this size.'), { code: 'SIZE_LIMIT' })
}

export async function encode(canvas, options, signal, avifEncoder)
{
  const ctx = context2D(canvas)
  const { outputType, format } = options
  if (outputType === 'canvas')
  {
    return canvas.transferToImageBitmap ? canvas.transferToImageBitmap() : createImageBitmap(canvas)
  }
  const type = format === 'jpg' ? 'image/jpeg' : `image/${format}`
  let pixels
  async function write(quality)
  {
    signal?.throwIfAborted()
    if (type === 'image/avif' && avifEncoder)
    {
      pixels ??= ctx.getImageData(0, 0, canvas.width, canvas.height)
      const bytes = await avifEncoder(pixels, quality)
      const header = String.fromCharCode(...new Uint8Array(bytes).subarray(0, 32))
      if (header.slice(4, 8) !== 'ftyp' || !header.includes('avif')) throw new Error('Invalid AVIF output.')
      return new Blob([bytes], { type })
    }
    const blob = canvas.convertToBlob
      ? await canvas.convertToBlob({ type, quality })
      : await canvasToBlob(canvas, type, quality)
    if (blob.type !== type)
    {
      throw Object.assign(new Error(`Encoder unavailable: ${type}`), { code: 'UNSUPPORTED' })
    }
    return blob
  }
  const blob = await compress(write, type, options)
  return outputType === 'blob' ? blob : fileReader(blob)
}
