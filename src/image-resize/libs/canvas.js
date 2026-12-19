import { checkCanvasSize, context2D } from './checks.js'
import { getLayout } from './numbers.js'

export function createCanvas(width, height)
{
  checkCanvasSize(width, height)
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(width, height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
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

// 크기 조절 후 시계 방향으로 회전하고 출력 좌표계에서 반전한다.
export function transform(source, { rotate = 0, flipX, flipY })
{
  if (!rotate && !flipX && !flipY) return source
  const { width, height } = source
  const target = rotate % 180 ? createCanvas(height, width) : createCanvas(width, height)
  const ctx = context2D(target)
  ctx.translate(target.width / 2, target.height / 2)
  ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1)
  ctx.rotate(rotate * Math.PI / 180)
  ctx.drawImage(source, -width / 2, -height / 2)
  source.width = 0
  return target
}
