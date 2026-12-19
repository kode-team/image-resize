import { decode, fetchImageData, sourceType } from './files.js'
import { resize, transform } from './canvas.js'
import filterSharpen from './filter-sharpen.js'
import { encode } from './output.js'

export async function processImage(src, options, report, signal, avifEncoder)
{
  let canvas
  let bitmap
  let code = 'FETCH_FAILED'
  try
  {
    const input = typeof src === 'string' ? await fetchImageData(src, signal) : src
    code = 'DECODE_FAILED'
    bitmap = input instanceof ImageBitmap ? input : await decode(input)
    report(0.3)
    signal?.throwIfAborted()
    if ((options.format === 'original' && options.outputType !== 'canvas') || options.metadata)
    {
      const type = options.rendered ? null : await sourceType(input)
      if (options.metadata)
      {
        return {
          width: bitmap.width, height: bitmap.height,
          type: options.rendered ? null : type || input.type || null,
          size: options.rendered ? null : input.size,
        }
      }
      if (!type) throw Object.assign(new Error('Original format unavailable.'), { code: 'UNSUPPORTED' })
      options.format = type.slice(6)
    }
    code = 'RESIZE_FAILED'
    const owned = bitmap
    bitmap = null
    canvas = resize(owned, options)
    canvas = transform(canvas, options)
    if (options.sharpen > 0) filterSharpen(canvas, options.sharpen)
    report(0.7)
    signal?.throwIfAborted()
    code = 'ENCODE_FAILED'
    return await encode(canvas, options, signal, avifEncoder)
  }
  catch (error)
  {
    throw Object.assign(new Error(error.message), {
      code: typeof error.code === 'string' ? error.code : code,
    })
  }
  finally
  {
    bitmap?.close()
    if (canvas) canvas.width = 0
  }
}
