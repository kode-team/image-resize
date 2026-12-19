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
  return await image.blob()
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
    if (canvas instanceof HTMLCanvasElement)
    {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Canvas encoding failed.')))
    }
    else
    {
      reject(new Error('The provided element is not a Canvas.'))
    }

  })
}

