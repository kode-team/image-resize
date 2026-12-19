/**
 * fetch image data
 * url 주소로 이미지를 가져온다.
 * @param {string} url
 * @return {Promise<Blob>}
 */
export async function fetchImageData(url)
{
  const image = await fetch(url)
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
 * @return {Promise<Blob>}
 */
export function canvasToBlob(canvas)
{
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Canvas encoding failed.')))
  })
}

/**
 * @param {string|Blob} src
 * @returns {Promise<ImageBitmap>}
 */
export async function decode(src)
{
  const input = typeof src === 'string' ? await fetchImageData(src) : src
  if (typeof createImageBitmap !== 'function') throw new Error('Worker lacks createImageBitmap.')
  try
  {
    return await createImageBitmap(input)
  }
  catch (error)
  {
    throw new Error('Cannot decode image: unsupported or damaged data.', { cause: error })
  }
}
