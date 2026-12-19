import { fileReader } from './files.js'

export async function base64(canvas, format, quality)
{
  return fileReader(await blob(canvas, format, quality))
}

export function blob(canvas, format = 'jpg', quality = .75)
{
  const type = format === 'jpg' ? 'image/jpeg' : `image/${format}`
  return canvas.convertToBlob({ type, quality })
}
