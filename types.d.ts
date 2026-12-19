export type Source = string | File | Blob | HTMLCanvasElement | HTMLImageElement | ImageBitmap | OffscreenCanvas

export interface OutputMap {
  base64: string
  blob: Blob
  canvas: HTMLCanvasElement
}

export type OutputType = keyof OutputMap

export type ResizeErrorCode = 'INVALID_OPTIONS' | 'INVALID_SOURCE' | 'UNSUPPORTED' | 'FETCH_FAILED'
  | 'DECODE_FAILED' | 'RESIZE_FAILED' | 'SIZE_LIMIT' | 'ENCODE_FAILED' | 'WORKER_FAILED' | 'ABORTED'

export interface ResizeError extends Error {
  code: ResizeErrorCode
}

export interface Options {
  fit?: 'legacy' | 'contain' | 'cover' | 'fill'
  withoutEnlargement?: boolean
  crop?: { x: number, y: number, width: number, height: number }
  signal?: AbortSignal
  resample?: number
  width?: number
  height?: number
  format?: 'png' | 'jpg' | 'jpeg' | 'webp' | 'avif' | 'original'
  rotate?: 0 | 90 | 180 | 270
  flipX?: boolean
  flipY?: boolean
  maxBytes?: number
  onProgress?: (fraction: number) => void
  avifEncoder?: (pixels: ImageData, quality: number) => Promise<ArrayBuffer>
  outputType?: OutputType
  quality?: number
  /** @deprecated Use resample instead. */
  reSample?: number
  sharpen?: number
  bgColor?: string
}

declare function imageResize(src: Source, options?: Options & { outputType?: 'base64' | undefined }): Promise<string>
declare function imageResize<T extends OutputType>(src: Source, options: Options & { outputType: T }): Promise<OutputMap[T]>
declare function imageResize(src: Source, options?: Options): Promise<OutputMap[OutputType]>

// 기존 선언에서 사용하던 타입 이름도 유지한다.
export type typeSource = Source
export type typeOptions = Options
export type typeOutput = Promise<OutputMap[OutputType]>

export interface ImageMetadata {
  width: number
  height: number
  type: string | null
  size: number | null
}

declare namespace imageResize {
  function metadata(src: Source, options?: Pick<Options, 'signal' | 'onProgress'>): Promise<ImageMetadata>
  function batch(sources: readonly Source[], options?: Options & { outputType?: 'base64' }): Promise<string[]>
  function batch<T extends OutputType>(sources: readonly Source[], options: Options & { outputType: T }): Promise<OutputMap[T][]>
  function batch(sources: readonly Source[], options?: Options): Promise<OutputMap[OutputType][]>
}

export default imageResize
