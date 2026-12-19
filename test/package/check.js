import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { verifyPackage } from './verify.js'

const dir = await mkdtemp(join(tmpdir(), 'image-resize-pack-'))
const maxBytes = 100 * 1024
const npm = (args, cwd) => execFileSync('npm', args, {
  cwd, shell: process.platform === 'win32', encoding: 'utf8',
  env: { ...process.env, npm_config_cache: join(dir, 'cache'), npm_config_pack_destination: dir,
    npm_config_dry_run: 'false', npm_config_ignore_scripts: 'true' },
})

try
{
  // prepack에서 실행해도 패키징 훅을 다시 호출하지 않는다.
  const [pack] = JSON.parse(npm(['pack', '--json', '--ignore-scripts']))
  const files = pack.files.map(file => file.path)
  const manifest = JSON.parse(await readFile('package.json', 'utf8'))
  const bundles = ['libs/imageResize.es.js', 'libs/imageResize.umd.js', 'libs/imageResize.cjs']
  const expected = [
    'package.json', 'README.md', 'README.en.md', 'LICENSE', 'libs/types.d.ts', 'libs/types.d.cts',
    ...bundles, ...bundles.map(name => name + '.map'),
  ]
  const workerMaps = files.filter(file => /^libs\/assets\/worker-[\w-]+\.js\.map$/.test(file))
  assert.equal(workerMaps.length, 1)
  assert.deepEqual(files.sort(), [...expected, ...workerMaps].sort())
  assert.ok(pack.size > 0 && pack.size <= maxBytes, `Archive size: ${pack.size} bytes`)
  for (const file of files.filter(name => name.endsWith('.map')))
  {
    const map = JSON.parse(await readFile(file, 'utf8'))
    assert.ok(map.sources.length && map.mappings.length, file)
  }
  assert.equal(manifest.exports['.'].import.default, './' + manifest.module)
  assert.equal(manifest.exports['.'].require.default, './' + manifest.main)
  assert.equal(manifest.exports['.'].import.types, './' + manifest.types)
  await writeFile(join(dir, 'package.json'), '{"private":true}')
  npm(['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', './' + pack.filename], dir)
  await verifyPackage(dir)
  console.log(`Verified ${pack.filename} (${files.length} files, ${pack.size} bytes)`)
}
finally
{
  await rm(dir, { recursive: true, force: true })
}
