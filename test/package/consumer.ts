import imageResize, { type Options, type Source, type OutputType } from 'image-resize'

declare const src: Source
declare const options: Options
declare const outputType: OutputType
const omitted: Promise<string> = imageResize(src)
const defaults: Promise<string> = imageResize(src, { width: 320, format: 'jpeg' })
const data: Promise<string> = imageResize(src, { outputType: 'base64' })
const file: Promise<Blob> = imageResize(src, { outputType: 'blob' })
const canvas: Promise<HTMLCanvasElement> = imageResize(src, { outputType: 'canvas' })
const dynamic: Promise<string | Blob | HTMLCanvasElement> = imageResize(src, options)
const variable: Promise<string | Blob | HTMLCanvasElement> = imageResize(src, { outputType })

// @ts-expect-error 지원하지 않는 출력 형식
imageResize(src, { outputType: 'file' })
// @ts-expect-error 옵션이 지정되지 않은 경우 문자열을 반환한다.
const invalid: Promise<Blob> = imageResize(src)
// @ts-expect-error 옵션 객체의 실제 출력 형식은 실행 시 결정된다.
const uncertain: Promise<string> = imageResize(src, options)

declare const input: ImageBitmap | HTMLImageElement | OffscreenCanvas
const cropped: Promise<Blob> = imageResize(input, {
  outputType: 'blob', fit: 'cover', withoutEnlargement: true, resample: 1,
  signal: new AbortController().signal, crop: { x: 0, y: 0, width: 16, height: 16 },
})
imageResize(src, { reSample: 2 })
// @ts-expect-error 지원하지 않는 크기 조절 방식
imageResize(src, { fit: 'stretch' })

const meta: Promise<import('image-resize').ImageMetadata> = imageResize.metadata(src)
const batch: Promise<Blob[]> = imageResize.batch([src, input], {
  rotate: 90, flipX: true, flipY: false, outputType: 'blob', format: 'original',
  maxBytes: 200000, onProgress: fraction => console.log(fraction),
})
imageResize(src, { format: 'avif', avifEncoder: async () => new ArrayBuffer(8) })
// @ts-expect-error 직각 단위만 지원한다.
imageResize(src, { rotate: 45 })
