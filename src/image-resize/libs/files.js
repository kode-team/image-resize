/**
 * fetch image data
 * url 주소로 이미지를 가져온다.
 * @param {string} url
 * @param {AbortSignal} [signal]
 * @return {Promise<Blob>}
 */
export async function fetchImageData(url, signal)
{
  const image = await fetch(url, { signal })
  if (!image.ok) throw new Error(`Image request failed: HTTP ${image.status}`)
  return image.blob()
}

/**
 * file reader
 * @param {Blob|File} file
 * @return {Promise<string>}
 */
export function fileReader(file)
{
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = e => resolve(e.target?.result)
    reader.onerror = () => reject(reader.error || new Error('File read failed.'))
    reader.onabort = () => reject(new Error('File read aborted.'))
    reader.readAsDataURL(file)
  })
}

/**
 * canvas to blob
 * @param {HTMLCanvasElement} canvas
 * @param {string} [type]
 * @param {number} [quality]
 * @return {Promise<Blob>}
 */
export function canvasToBlob(canvas, type, quality)
{
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Canvas encoding failed.')), type, quality)
  })
}

/**
 * @param {Blob} input
 * @returns {Promise<ImageBitmap>}
 */
export async function decode(input)
{
  if (typeof createImageBitmap !== 'function') throw new Error('Worker lacks createImageBitmap.')
  try
  {
    return await createImageBitmap(input, { imageOrientation: 'from-image' })
  }
  catch (error)
  {
    throw new Error('Cannot decode image: unsupported or damaged data.', { cause: error })
  }
}

// 확장자 대신 파일 헤더로 출력 가능한 원본 형식을 판별한다.
export async function sourceType(input)
{
  if (!(input instanceof Blob)) return null
  const bytes = new Uint8Array(await input.slice(0, 32).arrayBuffer())
  const header = String.fromCharCode(...bytes)
  if (header.startsWith('\xff\xd8\xff')) return 'image/jpeg'
  if (header.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png'
  if (header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP') return 'image/webp'
  if (header.slice(4, 8) === 'ftyp' && /avif|avis/.test(header)) return 'image/avif'
  return null
}
