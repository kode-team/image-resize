import imageResize = require('image-resize')
const data: Promise<string> = imageResize('photo.png')
const file: Promise<Blob> = imageResize('photo.png', { outputType: 'blob' })
// @ts-expect-error canvas 출력은 Blob이 아니다.
const invalid: Promise<Blob> = imageResize('photo.png', { outputType: 'canvas' })
