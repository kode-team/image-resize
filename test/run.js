import { verifyRegressions } from './browser/regressions.js'
import { verifyOrientation } from './browser/orientation.js'
import assert from 'node:assert/strict'
import { verifyPackage } from './package/verify.js'
import { copyFile, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { build } from 'vite'
import { verify, benchmark } from './browser/resize.js'
import { verifyDemo } from './browser/demo.js'

const dir = await mkdtemp(join(tmpdir(), 'resize-'))
const pkg = join(dir, 'node_modules/image-resize')
const outDir = join(pkg, 'libs')
let browser
try
{
  await mkdir(outDir, { recursive: true })
  const bench = process.argv.includes('--bench')
  const banner = bench ? await readFile('test/browser/measure.js', 'utf8') : ''
  await build({
    configFile: 'vite.config/vite.libs.js',
    logLevel: 'error',
    worker: { rolldownOptions: { output: { banner } } },
    build: { outDir, emptyOutDir: true },
  })
  await copyFile('package.json', join(pkg, 'package.json'))
  await verifyPackage(dir)

  browser = await chromium.launch()
  const page = await browser.newPage()
  const manifest = JSON.parse(await readFile(join(pkg, 'package.json'), 'utf8'))
  await page.route('http://localhost/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<title>resize</title>' })
    if (path === '/lib.js') return route.fulfill({ path: join(pkg, manifest.module) })
    if (path === '/404.png') return route.fulfill({ status: 404, body: 'missing' })
    return route.abort()
  })
  await page.goto('http://localhost/')
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.evaluate(async () => {
    globalThis.resizeImage = (await import('/lib.js')).default
  })
  if (process.argv.includes('--bench'))
  {
    console.log(browser.version(), JSON.stringify(await page.evaluate(benchmark)))
  }
  else
  {
    await verify(page)
    await verifyOrientation(page)
    await verifyRegressions(page)
    await verifyDemo(page, dir)
    console.log('Browser and package checks passed')
  }
  assert.deepEqual(errors, [])
}
finally
{
  await browser?.close()
  await rm(dir, { recursive: true, force: true })
}
