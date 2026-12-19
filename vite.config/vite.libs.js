import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

const projectName = 'imageResize'

export default defineConfig({
  publicDir: false,
  base: './',
  plugins: [{
    name: 'package-declarations',
    generateBundle({ format }) {
      if (format !== 'es') return
      for (const fileName of ['types.d.ts', 'types.d.cts'])
      {
        this.emitFile({ type: 'asset', fileName, source: readFileSync(fileName, 'utf8') })
      }
    },
  }],
  build: {
    outDir: 'libs',
    sourcemap: true,
    rolldownOptions: { output: { minify: true } },
    lib: {
      entry: 'src/image-resize/index.js',
      name: projectName,
      formats: ['es', 'umd', 'cjs'],
      fileName: format => format === 'cjs' ? projectName + '.cjs' : `${projectName}.${format}.js`,
    },
  },
})
