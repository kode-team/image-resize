import { expect, test } from 'bun:test'
import { checkOptions } from '../../src/image-resize/libs/checks.js'
import { getImageSize } from '../../src/image-resize/libs/numbers.js'

test('옵션을 생략하면 너비만 지정한다', () => {
  expect(checkOptions()).toStrictEqual({
    width: 320, height: undefined, format: 'jpg', outputType: 'base64',
    quality: .75, reSample: 2, sharpen: 0, bgColor: 'transparent',
  })
})

test('숫자 변환 실패와 0, 알 수 없는 키 처리', () => {
  const options = checkOptions({ width: 'bad', height: '80', quality: 0, reSample: NaN, extra: 1 })
  expect(options).toMatchObject({ width: 0, height: 80, quality: 0, reSample: 0 })
  expect(options).not.toHaveProperty('extra')
  expect(checkOptions({ quality: 1, reSample: 4 })).toMatchObject({ quality: 1, reSample: 4 })
})

for (const [w, h, input, width, height] of [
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
