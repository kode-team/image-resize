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
      // RGB만 보간한다. 레이어를 다시 합성하면 반투명 픽셀의 알파가 커진다.
      if (i % 4 === 3)
      {
        dst[i] = src[i]
        continue
      }
      const filtered = 5 * src[i]
        - (i >= start + 4 ? src[i - 4] : 0)
        - (i < end - 4 ? src[i + 4] : 0)
        - (y > 0 ? src[i - stride] : 0)
        - (y + 1 < height ? src[i + stride] : 0)
      const clamped = Math.min(255, Math.max(0, filtered))
      dst[i] = src[i] + (clamped - src[i]) * amount
    }
  }
  ctx.putImageData(result, 0, 0)
}
