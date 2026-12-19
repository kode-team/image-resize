import { defaultOptions } from './consts.js'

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
  if (target.height === undefined) result.height = undefined
  else if (target.width === undefined) result.width = undefined

  for (const key of ['width', 'height', 'quality', 'sharpen', 'reSample'])
  {
    const value = result[key]
    if (value === undefined) continue
    if (typeof value !== 'number' && !(typeof value === 'string' && value.trim()))
    {
      throw new TypeError(`Invalid ${key}.`)
    }
    const number = Number(value)
    const fraction = key === 'quality' || key === 'sharpen'
    const max = fraction ? 1 : key === 'reSample' ? 4 : Number.MAX_SAFE_INTEGER
    if (!Number.isFinite(number) || number < 0 || number > max || (!fraction && !Number.isInteger(number)))
    {
      throw new RangeError(`Invalid ${key}. Expected ${fraction ? 'a number' : 'an integer'} from 0 to ${max}.`)
    }
    result[key] = number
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
  if (src instanceof HTMLCanvasElement && src.width && src.height) return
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
  const maxSide = 32767
  const maxPixels = 268435456
  if (![width, height].every(n => Number.isFinite(n) && n >= 1 && n <= maxSide) || width * height > maxPixels)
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
