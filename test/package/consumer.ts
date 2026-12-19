import imageResize from 'image-resize'

const result: Promise<string | Blob | HTMLCanvasElement> =
  imageResize(new Blob(), { format: 'png', outputType: 'blob' })

// @ts-expect-error 지원하지 않는 출력 형식
imageResize('photo.png', { outputType: 'file' })

imageResize('photo.png')
imageResize('photo.png', {
  width: 320, height: undefined, format: 'jpeg', outputType: 'base64',
  quality: .75, reSample: 2, sharpen: 0, bgColor: 'transparent',
})
