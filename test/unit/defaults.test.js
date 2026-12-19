import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { defaultOptions } from '../../src/image-resize/libs/consts.js'

for (const file of ['README.md', 'README.en.md'])
{
  test(`${file} 옵션 표와 타입 선언이 런타임 기본값과 일치한다`, () => {
    const readme = readFileSync(file, 'utf8')
    const types = readFileSync('types.d.ts', 'utf8')
    const rows = readme.split('\n').map(line => line.split('|').map(cell => cell.trim()))
    for (const [key, value] of Object.entries(defaultOptions))
    {
      const row = rows.find(cells => cells[1] === key)
      expect(row?.[3]).toBe('`' + String(value) + '`')
      expect(types).toContain(key + '?:')
    }
  })
}
