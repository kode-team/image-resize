// 웹 워커 통신용 메시지
export const WORKER_MESSAGE = {
  START: 'START',
  END: 'END',
  PROGRESS: 'PROGRESS',
  ERROR: 'ERROR',
}

export const MAX_RESAMPLE = 4
export const MAX_CANVAS_SIDE = 32767
export const MAX_CANVAS_PIXELS = 268435456

export const defaultOptions = Object.freeze({
  width: 320,
  height: undefined,
  format: 'jpg',
  outputType: 'base64',
  quality: .75,
  resample: 2,
  fit: 'legacy',
  withoutEnlargement: false,
  sharpen: 0,
  bgColor: 'transparent',
})
