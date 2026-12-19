import { createCanvas } from './canvas.js'
import { context2D } from './checks.js'

/**
 * 중심 픽셀에 5를 곱하고 상하좌우를 뺀다. 이미지 밖은 투명한 검정으로 처리한다.
 * @param {OffscreenCanvas} canvas
 * @param {number} amount
 */
export default function filterSharpen(canvas, amount)
{
  const { width, height } = canvas
  const ctx = context2D(canvas)
  const src = ctx.getImageData(0, 0, width, height).data
  const result = ctx.createImageData(width, height)
  const dst = result.data
  const stride = width * 4
  for (let y = 0; y < height; y++)
  {
    const start = y * stride
    const end = start + stride
    for (let i = start; i < end; i++)
    {
      dst[i] = 5 * src[i]
        - (i >= start + 4 ? src[i - 4] : 0)
        - (i < end - 4 ? src[i + 4] : 0)
        - (y > 0 ? src[i - stride] : 0)
        - (y + 1 < height ? src[i + stride] : 0)
    }
  }
  const layer = createCanvas(width, height)
  ctx.save()
  try
  {
    context2D(layer).putImageData(result, 0, 0)
    ctx.globalAlpha = amount
    ctx.drawImage(layer, 0, 0)
  }
  finally
  {
    ctx.restore()
    layer.width = 0
  }
}
