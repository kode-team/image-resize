import { checkCanvasSize, context2D } from './checks.js'
import { getLayout } from './numbers.js'

export function createCanvas(width, height)
{
  checkCanvasSize(width, height)
  return new OffscreenCanvas(width, height)
}

// 확대 보간이 선택 영역 밖의 픽셀을 참조하지 않도록 경계를 분리한다.
function drawRegion(ctx, bitmap, region)
{
  const { x, y, width, height } = region
  const { width: dw, height: dh } = ctx.canvas
  const cropped = width < bitmap.width || height < bitmap.height
  if (!cropped || (dw <= width && dh <= height))
  {
    ctx.drawImage(bitmap, x, y, width, height, 0, 0, dw, dh)
    return
  }

  // cover의 소수점 좌표는 중간 캔버스 안에서도 같은 위치를 가리켜야 한다.
  const left = Math.floor(x)
  const top = Math.floor(y)
  const w = Math.ceil(x + width) - left
  const h = Math.ceil(y + height) - top
  const clipped = createCanvas(w, h)
  try
  {
    context2D(clipped).drawImage(bitmap, left, top, w, h, 0, 0, w, h)
    ctx.drawImage(clipped, x - left, y - top, width, height, 0, 0, dw, dh)
  }
  finally
  {
    clipped.width = 0
  }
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
        drawRegion(ctx, bitmap, region)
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
