// 웹 워커 통신용 메시지
export const WORKER_MESSAGE = {
  START: 'START',
  END: 'END',
  ERROR: 'ERROR',
}

// 이미지 라시아즈 옵션
export const defaultOptions = {
  width: 320,
  height: 240,
  format: 'jpg', // png,jpg,webp
  outputType: 'base64', // base64,canvas,blob
  quality: .75,
  reSample: 2,
  sharpen: 0,
  bgColor: 'transparent',
}
