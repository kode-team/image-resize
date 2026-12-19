import { execFileSync } from 'node:child_process'
import { copyFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

export async function verifyPackage(dir)
{
  const esm = join(dir, 'consumer.mts')
  const cjs = join(dir, 'consumer.cts')
  await copyFile('test/package/consumer.ts', esm)
  await copyFile('test/package/consumer.cts', cjs)
  const run = args => execFileSync(process.execPath, args, { cwd: dir, stdio: 'inherit' })
  const tsc = [resolve('node_modules/typescript/bin/tsc'), '--strict', '--noEmit']
  run([...tsc, '--module', 'nodenext', esm, cjs])
  run([...tsc, '--module', 'esnext', '--moduleResolution', 'bundler', esm])
  run(['--input-type=module', '-e',
    "import resize from 'image-resize'; if (typeof resize !== 'function') throw Error('ESM')",
  ])
  run(['--input-type=commonjs', '-e',
    "if (typeof require('image-resize') !== 'function') throw Error('CommonJS')",
  ])
}
