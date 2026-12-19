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
}
