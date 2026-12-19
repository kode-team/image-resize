import { expect, test } from 'bun:test'
import { checkOptions, checkCanvasSize, context2D } from '../../src/image-resize/libs/checks.js'
import { getImageSize, getLayout } from '../../src/image-resize/libs/numbers.js'

test('옵션을 생략하면 너비만 지정한다', () => {
  expect(checkOptions()).toStrictEqual({
    width: 320, height: undefined, format: 'jpg', outputType: 'base64',
    quality: .75, resample: 2, fit: 'legacy', withoutEnlargement: false, sharpen: 0, bgColor: 'transparent',
  })
})

test('숫자 문자열과 0, 알 수 없는 키 처리', () => {
  const options = checkOptions({ width: '0', height: '80', quality: 0, resample: 0, extra: 1 })
  expect(options).toMatchObject({ width: 0, height: 80, quality: 0, resample: 0 })
  expect(options).not.toHaveProperty('extra')
  expect(checkOptions({ quality: 1, resample: 4 })).toMatchObject({ quality: 1, resample: 4 })
})

for (const [w, h, input, width, height] of [
  [800, 400, { width: '', height: '' }, 800, 400],
  [800, 400, { width: '', height: 120 }, 240, 120],
  [800, 400, { width: 120, height: '' }, 120, 60],
  [800, 400, { width: '' }, 800, 400],
  [1000, 1, { width: 1 }, 1, 1],
  [800, 400, {}, 320, 160],
  [400, 800, { width: 100 }, 100, 200],
  [400, 400, { height: 80 }, 80, 80],
  [800, 400, { width: 200, height: 300 }, 600, 300],
  [800, 400, { width: 200, height: 200 }, 400, 200],
  [800, 400, { width: 300, height: 200 }, 300, 150],
  [800, 400, { width: 0, height: 0 }, 800, 400],
])
{
  test(`${w}×${h} ${JSON.stringify(input)} → ${width}×${height}`, () => {
    const options = checkOptions(input)
    expect(getImageSize(w, h, options.width, options.height)).toEqual({ width, height })
  })
}

for (const key of ['width', 'height', 'resample', 'quality', 'sharpen'])
{
  test(`${key} 범위와 유한성`, () => {
    const fraction = ['quality', 'sharpen'].includes(key)
    for (const value of [-1, NaN, Infinity, null, true, 'bad', fraction ? 1.1 : .5])
    {
      expect(() => checkOptions({ [key]: value })).toThrow(key)
    }
  })
}

test('잘못된 옵션과 형식 거부', () => {
  for (const input of [null, [], { resample: 5 }, { format: 'gif' }, { outputType: 'url' }, { bgColor: 42 }])
  {
    expect(() => checkOptions(input)).toThrow()
  }
})

test('캔버스 제한과 컨텍스트 손실', () => {
  expect(() => checkCanvasSize(32767, 1)).not.toThrow()
  expect(() => checkCanvasSize(32768, 1)).toThrow()
  expect(() => checkCanvasSize(20000, 20000)).toThrow()
  expect(() => context2D({ getContext: () => null })).toThrow()
  expect(() => context2D({ getContext: () => ({ isContextLost: () => true }) })).toThrow()
})

test('기존 옵션 별칭과 새 옵션의 우선순위', () => {
  expect(checkOptions({ reSample: 3 }).resample).toBe(3)
  expect(checkOptions({ resample: 0, reSample: 3 }).resample).toBe(0)
  for (const input of [{ fit: 'stretch' }, { withoutEnlargement: 1 }, { crop: {} }, { signal: {} }])
  {
    expect(() => checkOptions(input)).toThrow()
  }
})

test('맞춤 방식, 중앙 자르기와 확대 방지', () => {
  const layout = (fit, extra = {}) => getLayout(800, 400, { width: 200, height: 200, fit, ...extra })
  expect(layout('contain').size).toEqual({ width: 200, height: 100 })
  expect(layout('cover').region).toEqual({ x: 200, y: 0, width: 400, height: 400 })
  expect(layout('fill').size).toEqual({ width: 200, height: 200 })
  expect(layout('fill').region.width).toBe(800)
  for (const fit of ['contain', 'cover', 'legacy', 'fill'])
  {
    const { size } = layout(fit, { width: 1200, height: 1200, withoutEnlargement: true })
    expect(size.width).toBeLessThanOrEqual(800)
    expect(size.height).toBeLessThanOrEqual(400)
  }
  expect(layout('cover', { width: 1200, height: 1200, withoutEnlargement: true }).size)
    .toEqual({ width: 400, height: 400 })
})

test('비율 계산에서 정수 크기를 유지하고 실제 소수 부분만 내린다', () => {
  expect(getImageSize(22, 22, 15)).toEqual({ width: 15, height: 15 })
  expect(getImageSize(44, 22, undefined, 15)).toEqual({ width: 30, height: 15 })
  expect(getImageSize(4, 3, 5).height).toBe(3.75)
})

test('1.4.3과 동일하게 숫자 옵션의 빈 문자열과 공백을 0으로 변환한다', () => {
  for (const value of ['', '  '])
  {
    expect(checkOptions({ quality: value, sharpen: value, reSample: value }))
      .toMatchObject({ quality: 0, sharpen: 0, resample: 0 })
    expect(checkOptions({ resample: value, reSample: 3 }).resample).toBe(0)
  }
})

test('지원하는 이미지 MIME 타입만 포맷 이름으로 정규화한다', () => {
  for (const format of ['jpeg', 'jpg', 'png', 'webp'])
  {
    expect(checkOptions({ format: 'image/' + format }).format).toBe(format)
  }
  expect(checkOptions({ format: ' IMAGE/JPEG ' }).format).toBe('jpeg')
  for (const format of ['image/gif', 'text/png', 'image/', '', null])
  {
    expect(() => checkOptions({ format })).toThrow('format')
  }
})
