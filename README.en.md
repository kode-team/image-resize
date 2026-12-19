# image-resize

[한국어](./README.md) · [Demo](https://kode-team.github.io/image-resize/)

Resize images in the browser while preserving their aspect ratio. The library uses a Web Worker and OffscreenCanvas and has no runtime package dependencies.

## Install

```sh
npm install image-resize
```

Use the default ESM export below, `const imageResize = require('image-resize')` in a CommonJS bundle, or load `libs/imageResize.umd.js` as a classic browser script to get the global `imageResize` function.

## Inputs and error handling

The following examples assume a file input and a canvas with content. Use an absolute URL for worker requests. Remote servers must allow cross-origin requests.

```javascript
import imageResize from 'image-resize'

async function preview(source) {
  try {
    const result = await imageResize(source, { width: 320, outputType: 'canvas' })
    document.body.append(result)
  } catch (error) {
    console.error('Resize failed', error.message)
  }
}

// URL
await preview(new URL('photo.jpg', document.baseURI).href)

// File
const input = document.querySelector('input[type=file]')
input.addEventListener('change', () => {
  if (input.files[0]) preview(input.files[0])
})

// HTMLCanvasElement
const canvas = document.querySelector('canvas')
await preview(canvas)

// Blob
canvas.toBlob(blob => {
  if (blob) preview(blob)
}, 'image/png')
```

## Options and results

`imageResize(source, options?)` returns a Promise. Invalid options, HTTP errors, decoding failures and canvas allocation failures reject it.

| Option | Type | Default | Meaning |
| --- | --- | --- | --- |
| width | number | `320` | Target width in pixels |
| height | number | `undefined` | Target height in pixels |
| format | string | `jpg` | jpg, jpeg, png, webp, avif or original |
| outputType | string | `base64` | base64 returns a data URL, blob a Blob, canvas an HTMLCanvasElement |
| quality | number | `0.75` | JPEG or WebP encoding quality from 0 to 1 |
| resample | number | `2` | Maximum number of halving steps, integer from 0 to 4 |
| fit | string | `legacy` | legacy, contain, cover or fill |
| withoutEnlargement | boolean | `false` | Limit output to the source or crop dimensions |
| crop | object | `undefined` | Source pixel rectangle { x, y, width, height } |
| signal | AbortSignal | `undefined` | Cancel preparation or worker processing |
| sharpen | number | `0` | Sharpening strength from 0 to 1 |
| bgColor | string | `transparent` | Canvas fill color applied at the final size |

Use nonnegative integers for dimensions. Omit both for a width of 320. Set one positive dimension to scale by that axis. In legacy mode, when both are positive, the larger number determines the axis and height wins ties. For example, an 800 × 400 input with width 200 and height 300 becomes 600 × 300. Setting both to zero keeps the original size. Upscaling is possible.

Each side is at least one pixel. Output and intermediate canvases are limited to 32,767 pixels per side and 268,435,456 pixels total. Browsers can impose smaller limits. Reduce the target size or resample if allocation fails. The worker skips intermediate steps at or above the original size. Canvas output bypasses encoding, so format and quality have no effect on it.

## Fitting, cropping and cancellation

With two positive dimensions, `contain` preserves aspect ratio inside the bounds without padding, `cover` crops around the center to fill the box, and `fill` stretches both axes independently. With one positive dimension all modes preserve aspect ratio. Set `withoutEnlargement: true` to cap upscaling. The result may be smaller than requested. Fill caps each axis separately.

The optional crop is applied before fitting. Use nonnegative integer coordinates from the top left and positive integer dimensions. The entire rectangle must fit inside the source. The old `reSample` spelling remains supported. `resample` takes precedence.

You can also pass an HTMLImageElement, ImageBitmap or OffscreenCanvas. The library waits for image decoding and leaves caller-owned bitmaps and canvases usable.

```js
const controller = new AbortController()
const task = imageResize(document.querySelector('img'), {
  width: 200, height: 200, fit: 'cover', withoutEnlargement: true,
  crop: { x: 0, y: 0, width: 400, height: 300 },
  resample: 2, signal: controller.signal, outputType: 'blob',
})
// Call controller.abort() from a cancel button.
try {
  const blob = await task
  console.log(blob.size)
} catch (error) {
  if (error.code !== 'ABORTED') throw error
}
```

Cancellation rejects the pending call with AbortError and terminates its worker. Browser decoding or canvas conversion already in progress may still finish. The library discards late results.

Use `error.code` to distinguish INVALID_OPTIONS, INVALID_SOURCE, UNSUPPORTED, FETCH_FAILED, DECODE_FAILED, RESIZE_FAILED (including out-of-bounds crops), ENCODE_FAILED, WORKER_FAILED and ABORTED. Types include ResizeError and ResizeErrorCode.

## Transform, inspect and batch

~~~js
const info = await imageResize.metadata(file)
console.log(info.width, info.height, info.type, info.size)

const results = await imageResize.batch([file, anotherFile], {
  width: 640, rotate: 90, flipX: true,
  outputType: 'blob', format: 'webp', maxBytes: 150000,
  onProgress: fraction => console.log(Math.round(fraction * 100)),
})
~~~

- EXIF orientation is applied before cropping and resizing. Rotate clockwise by 0, 90, 180 or 270 degrees, then mirror horizontally with flipX or vertically with flipY. Quarter turns swap output dimensions.
- metadata reports oriented source dimensions, MIME type and byte count. For canvas, bitmap and image element inputs, type and size are null. Raw EXIF tags are not returned or preserved.
- batch processes one source at a time in input order and stops on failure or cancellation. onProgress receives stage fractions from 0 to 1, weighted equally per image.
- `format: 'original'` identifies JPEG, PNG, WebP or AVIF from URL, File or Blob headers and re-encodes in that format. Unknown formats reject with UNSUPPORTED.
- maxBytes sets a positive integer limit on the encoded file size. JPEG, WebP and AVIF search qualities up to the given quality. PNG only checks the size. An unreachable target rejects with SIZE_LIMIT. Dimensions stay fixed. Canvas output cannot use maxBytes.

### AVIF and main-thread processing

If native AVIF encoding is unavailable, the call rejects with UNSUPPORTED. Install the optional encoder with `npm install @jsquash/avif` and provide the following callback. The demo loads it on demand.

~~~js
const result = await imageResize(file, {
  format: 'avif',
  outputType: 'blob',
  avifEncoder: async (pixels, quality) => {
    const { default: encode } = await import('@jsquash/avif/encode.js')
    return encode(pixels, { quality: Math.round(quality * 100) })
  },
})
~~~

The library runs on the main thread if Worker or OffscreenCanvas is missing, worker construction fails or a custom AVIF encoder is selected. Large jobs can block the UI in this mode. HTML canvas replaces a missing OffscreenCanvas. Both paths require createImageBitmap.

## TypeScript

```ts
import imageResize, { type Options, type Source } from 'image-resize'

async function convert(src: Source) {
  const options = { format: 'webp', outputType: 'blob' } satisfies Options
  const file = await imageResize(src, options) // Blob
  const url = await imageResize(src) // string
  const canvas = await imageResize(src, { outputType: 'canvas' }) // HTMLCanvasElement
  return { file, url, canvas }
}
```

A dynamic Options object can produce a union of all three result types. OutputType and OutputMap are also exported.

## Browser support

Tested with Playwright on Chromium 161.0.8219.4 on macOS arm64. Firefox and Safari were not tested. Node.js checks cover module loading and types only.

The browser needs a 2D canvas context, createImageBitmap, ImageBitmap, HTMLCanvasElement, Blob and FileReader. URL input uses fetch. Canvas input requires a readable canvas and toBlob. Output uses convertToBlob or transferToImageBitmap.

## Demo

Enter a URL or drop a file onto the file selector. The file takes precedence until you edit the URL. Click **이미지 변환** to compare the original and result. Zoom both panes up to 8× and scroll either pane to inspect the same area.

Timing covers the resize call, excluding the demo's URL download and preview rendering. Size reduction is 100 × (1 − output bytes / input bytes). Increases are labeled separately. Data URLs use the decoded file size and canvas results use the size of a PNG export.

## Development

Use Node.js 24, npm and Bun 1.4.5. Commit dependency changes with bun.lock.

```sh
bun install --frozen-lockfile
bun run playwright install chromium --only-shell
bun run dev
```

Run `bun run lint`, `bun run test` and `bun run bench` for checks and benchmarks. Build the demo with `bun run build:demo`, the library with `bun run build:lib`, or both with `bun run build`. Use `bun run preview` for the built demo.

Track docs/ and libs/ in Git. Run `bun run check:package` after building the library to validate the npm archive, size budget, source maps, offline installation, entry points and types. The npm prepack hook builds the library and runs these checks. See [CHANGELOG.md](./CHANGELOG.md) for versioning.
