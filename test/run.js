import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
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
  await copyFile('types.d.ts', join(outDir, 'types.d.ts'))
  await copyFile('test/package/consumer.ts', join(dir, 'consumer.ts'))
  execFileSync('node_modules/.bin/tsc', [
    '--strict', '--noEmit', '--module', 'esnext', '--moduleResolution', 'bundler',
    join(dir, 'consumer.ts'),
  ], { stdio: 'inherit' })
  execFileSync(process.execPath, ['--input-type=module', '-e',
    "import resize from 'image-resize'; if (typeof resize !== 'function') throw Error('ESM')",
  ], { cwd: dir })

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
