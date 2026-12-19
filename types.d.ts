export type Source = string | File | Blob | HTMLCanvasElement

export interface OutputMap {
  base64: string
  blob: Blob
  canvas: HTMLCanvasElement
}

export type OutputType = keyof OutputMap

export interface Options {
  width?: number
  height?: number
  format?: 'png' | 'jpg' | 'jpeg' | 'webp'
  outputType?: OutputType
  quality?: number
  reSample?: number
  sharpen?: number
  bgColor?: string
}

export default function imageResize(src: Source, options?: Options & { outputType?: 'base64' | undefined }): Promise<string>
export default function imageResize<T extends OutputType>(src: Source, options: Options & { outputType: T }): Promise<OutputMap[T]>
export default function imageResize(src: Source, options?: Options): Promise<OutputMap[OutputType]>

// 기존 선언에서 사용하던 타입 이름도 유지한다.
export type typeSource = Source
export type typeOptions = Options
export type typeOutput = Promise<OutputMap[OutputType]>
