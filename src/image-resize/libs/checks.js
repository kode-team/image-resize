import { defaultOptions, MAX_RESAMPLE, MAX_CANVAS_SIDE, MAX_CANVAS_PIXELS } from './consts.js'

export function checkOptions(target = {})
{
  if (!target || typeof target !== 'object' || Array.isArray(target))
  {
    throw new TypeError('Expected an options object.')
  }
  const result = {}
  for (const key of Object.keys(defaultOptions))
  {
    result[key] = target[key] === undefined ? defaultOptions[key] : target[key]
  }
  if (target.height !== undefined && target.width === undefined) result.width = undefined

  if (target.resample === undefined && target.reSample !== undefined) result.resample = target.reSample
  if (!['legacy', 'contain', 'cover', 'fill'].includes(result.fit)) throw new TypeError('Invalid fit.')
  if (typeof result.withoutEnlargement !== 'boolean') throw new TypeError('Invalid withoutEnlargement.')
  if (target.signal !== undefined && !(target.signal instanceof AbortSignal)) throw new TypeError('Invalid signal.')
  if (target.crop !== undefined)
  {
    const { x, y, width, height } = target.crop ?? {}
    if (![x, y, width, height].every(Number.isSafeInteger) || x < 0 || y < 0 || width < 1 || height < 1)
    {
      throw new RangeError('Invalid crop rectangle.')
    }
    result.crop = { x, y, width, height }
  }

  for (const key of ['width', 'height', 'quality', 'sharpen', 'resample'])
  {
    const value = result[key]
    if (value === undefined) continue
    if (typeof value !== 'number' && typeof value !== 'string')
    {
      throw new TypeError(`Invalid ${key}.`)
    }
    // 1.4.3에서 폼의 빈 숫자 입력은 생략과 달리 0으로 처리했다.
    const number = Number(value)
    const fraction = key === 'quality' || key === 'sharpen'
    const max = fraction ? 1 : key === 'resample' ? MAX_RESAMPLE : Number.MAX_SAFE_INTEGER
    if (!Number.isFinite(number) || number < 0 || number > max || (!fraction && !Number.isInteger(number)))
    {
      throw new RangeError(`Invalid ${key === 'resample' ? 'resample (reSample)' : key}. Expected ${fraction ? 'a number' : 'an integer'} from 0 to ${max}.`)
    }
    result[key] = number
  }
  if (typeof result.format === 'string')
  {
    result.format = result.format.trim().toLowerCase().replace(/^image\//, '')
  }
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(result.format)) throw new TypeError('Invalid format.')
  if (!['base64', 'blob', 'canvas'].includes(result.outputType)) throw new TypeError('Invalid outputType.')
  if (typeof result.bgColor !== 'string' || !result.bgColor.trim()) throw new TypeError('Invalid bgColor.')
  return result
}

export function checkSource(src)
{
  if (typeof src === 'string' && src.trim()) return
  if (src instanceof Blob && src.size > 0) return
  if (src instanceof HTMLImageElement && (src.currentSrc || src.src)) return
  if ((src instanceof HTMLCanvasElement || src instanceof ImageBitmap || src instanceof OffscreenCanvas)
    && src.width && src.height) return
  throw new TypeError('Invalid image data.')
}

export function checkSupport()
{
  for (const name of ['Worker', 'OffscreenCanvas', 'createImageBitmap', 'ImageBitmap', 'HTMLCanvasElement', 'Blob', 'FileReader'])
  {
    if (typeof globalThis[name] !== 'function') throw new Error(`Unsupported browser API: ${name}`)
  }
}

// 중간 캔버스도 할당 전에 검사한다. 실제 한도는 브라우저와 가용 메모리에 따라 더 낮을 수 있다.
export function checkCanvasSize(width, height)
{
  if (![width, height].every(n => Number.isFinite(n) && n >= 1 && n <= MAX_CANVAS_SIDE) || width * height > MAX_CANVAS_PIXELS)
  {
    throw new RangeError(`Unsupported canvas size: ${width} × ${height}`)
  }
}

export function context2D(canvas)
{
  const ctx = canvas.getContext('2d')
  if (!ctx || ctx.isContextLost?.()) throw new Error('Canvas context unavailable or lost.')
  return ctx
}
