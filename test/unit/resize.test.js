import { expect, test } from 'bun:test'
import { checkOptions, checkCanvasSize, context2D } from '../../src/image-resize/libs/checks.js'
import { getImageSize } from '../../src/image-resize/libs/numbers.js'

test('옵션을 생략하면 너비만 지정한다', () => {
  expect(checkOptions()).toStrictEqual({
    width: 320, height: undefined, format: 'jpg', outputType: 'base64',
    quality: .75, reSample: 2, sharpen: 0, bgColor: 'transparent',
  })
})

test('숫자 문자열과 0, 알 수 없는 키 처리', () => {
  const options = checkOptions({ width: '0', height: '80', quality: 0, reSample: 0, extra: 1 })
  expect(options).toMatchObject({ width: 0, height: 80, quality: 0, reSample: 0 })
  expect(options).not.toHaveProperty('extra')
  expect(checkOptions({ quality: 1, reSample: 4 })).toMatchObject({ quality: 1, reSample: 4 })
})

for (const [w, h, input, width, height] of [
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

for (const key of ['width', 'height', 'reSample', 'quality', 'sharpen'])
{
  test(`${key} 범위와 유한성`, () => {
    const fraction = ['quality', 'sharpen'].includes(key)
    for (const value of [-1, NaN, Infinity, '', null, true, 'bad', fraction ? 1.1 : .5])
    {
      expect(() => checkOptions({ [key]: value })).toThrow(key)
    }
  })
}

test('잘못된 옵션과 형식 거부', () => {
  for (const input of [null, [], { reSample: 5 }, { format: 'gif' }, { outputType: 'url' }, { bgColor: 42 }])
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
