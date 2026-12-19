import assert from 'node:assert/strict'
import { join } from 'node:path'
import { build } from 'vite'
import { defaultOptions } from '../../src/image-resize/libs/consts.js'

export async function verifyDemo(page, dir)
{
  const outDir = join(dir, 'demo')
  await build({
    configFile: 'vite.config/vite.docs.js',
    logLevel: 'error',
    build: { outDir, emptyOutDir: true },
  })
  await page.route('http://localhost/demo/**', route => {
    const file = new URL(route.request().url()).pathname.split('/').pop()
    return route.fulfill({ path: join(outDir, file || 'index.html') })
  })
  await page.goto('http://localhost/demo/')
  const values = await page.locator('#form').evaluate(form => Object.fromEntries(new FormData(form)))
  for (const [name, value] of Object.entries(defaultOptions))
  {
    assert.equal(values[name], String(value ?? ''), name)
  }
  await page.locator('[name=url]').fill(await page.evaluate(() => {
    const source = document.createElement('canvas')
    source.width = 32
    source.height = 16
    return source.toDataURL()
  }))
  await page.locator('button[type=submit]').click()
  const image = page.locator('#result img')
  await image.waitFor({ timeout: 5000 })
  assert.match(await image.getAttribute('src'), /^data:image\/jpeg;base64,/)
  assert.equal(await image.evaluate(async img => {
    await img.decode()
    return img.naturalWidth
  }), defaultOptions.width)

  const upload = await page.evaluateHandle(async () => {
    const source = document.createElement('canvas')
    source.width = 800
    source.height = 400
    const png = await new Promise(resolve => source.toBlob(resolve))
    const data = new DataTransfer()
    data.items.add(new File([png], 'sample.png', { type: 'image/png' }))
    return data
  })
  await page.locator('#drop-zone').dispatchEvent('drop', { dataTransfer: upload })
  await upload.dispose()
  assert.match(await page.locator('#file-upload-info').textContent(), /sample.png/)
  await page.selectOption('[name=outputType]', 'blob')
  await page.locator('button[type=submit]').click()
  await image.waitFor({ timeout: 5000 })
  assert.match(await image.getAttribute('src'), /^blob:/)
  assert.match(await page.locator('#metrics').textContent(), /[\d.]+ ms · 용량 (감소|증가) [\d.]+%/)
  assert.match(await page.locator('#original-info').textContent(), /800 × 400 · \d/)
  assert.match(await page.locator('#result-info').textContent(), /320 × 160 · \d/)
  await page.selectOption('#zoom', '4')
  await page.locator('#original').evaluate(el => {
    el.scrollLeft = 120
    el.scrollTop = 60
  })
  await page.waitForFunction(() => {
    const result = document.getElementById('result')
    return result.scrollLeft === 120 && result.scrollTop === 60
  }, null, { timeout: 3000 })
  await page.selectOption('[name=outputType]', 'canvas')
  await page.locator('button[type=submit]').click()
  await page.locator('#result canvas').waitFor({ timeout: 5000 })
  assert.match(await page.locator('#metrics').textContent(), /PNG/)
  await page.fill('[name=cropWidth]', '100')
  await page.fill('[name=cropHeight]', '80')
  await page.selectOption('[name=fit]', 'contain')
  await page.selectOption('[name=withoutEnlargement]', 'true')
  await page.locator('button[type=submit]').click()
  await page.getByText(/100 × 80/).waitFor({ timeout: 5000 })
  await page.selectOption('[name=format]', 'avif')
  await page.selectOption('[name=outputType]', 'blob')
  await page.locator('button[type=submit]').click()
  await page.waitForFunction(() => document.querySelector('#result img') || document.querySelector('#status').textContent, null, { timeout: 15000 })
  assert.equal(await page.locator('#status').textContent(), '')
  const avif = await image.evaluate(async img => {
    await img.decode()
    const file = await (await fetch(img.src)).blob()
    return [file.type, await file.slice(4, 12).text(), img.naturalWidth]
  })
  assert.deepEqual(avif, ['image/avif', 'ftypavif', 100])
  await page.locator('[name=url]').fill('http://localhost/404.png')
  assert.equal(await page.locator('#file-upload-info').textContent(), '')
  await page.locator('button[type=submit]').click()
  await page.getByText(/HTTP 404/).waitFor({ timeout: 5000 })
  assert.ok(await page.locator('button[type=submit]').isEnabled())
  await page.evaluate(() => {
    document.querySelector('button[type=submit]').click()
    document.getElementById('cancel').click()
  })
  await page.getByText('작업을 취소했습니다.').waitFor({ timeout: 5000 })
}
