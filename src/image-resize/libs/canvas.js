import { checkCanvasSize, context2D } from './checks.js'
import { getImageSize } from './numbers.js'

export function createCanvas(width, height)
{
  checkCanvasSize(width, height)
  return new OffscreenCanvas(width, height)
}

/**
 * 입력 비트맵의 소유권을 넘겨받아 첫 그리기 직후 해제한다.
 * @param {ImageBitmap} bitmap
 * @param {{ width?: number, height?: number, reSample: number, bgColor: string }} options
 * @returns {OffscreenCanvas}
 */
export function resize(bitmap, options)
{
  let source = bitmap
  try
  {
    const size = getImageSize(bitmap.width, bitmap.height, options.width, options.height)
    let scale = 2 ** options.reSample
    while (scale > 1 && (size.width * scale >= bitmap.width || size.height * scale >= bitmap.height))
    {
      scale /= 2
    }
    while (scale >= 1)
    {
      const canvas = createCanvas(Math.floor(size.width * scale), Math.floor(size.height * scale))
      const ctx = context2D(canvas)
      if (scale === 1 && options.bgColor !== 'transparent')
      {
        ctx.fillStyle = options.bgColor
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
      if (source === bitmap) bitmap.close()
      else source.width = 0
      source = canvas
      scale /= 2
    }
    return source
  }
  catch (error)
  {
    if (source === bitmap) bitmap.close()
    else source.width = 0
    throw error
  }
}
