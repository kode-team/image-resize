import { checkCanvasSize, context2D } from './checks.js'
import { getLayout } from './numbers.js'

export function createCanvas(width, height)
{
  checkCanvasSize(width, height)
  return new OffscreenCanvas(width, height)
}

/**
 * 입력 비트맵의 소유권을 넘겨받아 첫 그리기 직후 해제한다.
 * @param {ImageBitmap} bitmap
 * @param {{ width?: number, height?: number, resample: number, bgColor: string, fit: string, withoutEnlargement: boolean, crop?: object }} options
 * @returns {OffscreenCanvas}
 */
export function resize(bitmap, options)
{
  let source = bitmap
  try
  {
    const { size, region } = getLayout(bitmap.width, bitmap.height, options)
    let scale = 2 ** options.resample
    while (scale > 1 && (size.width * scale >= region.width || size.height * scale >= region.height))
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
      if (source === bitmap)
      {
        ctx.drawImage(bitmap, region.x, region.y, region.width, region.height, 0, 0, canvas.width, canvas.height)
        bitmap.close()
      }
      else
      {
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
        source.width = 0
      }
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
