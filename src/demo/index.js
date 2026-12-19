import { canvasToBlob, fetchImageData } from '../image-resize/libs/files.js'
import { version } from '../../package.json'
import { defaultOptions, MAX_RESAMPLE } from '../image-resize/libs/consts.js'
import imageResize from '../image-resize/index.js'
import { fileUploader, getByte } from './libs.js'
import './fonts.css'
import './index.css'

const $form = document.getElementById('form')
const $result = document.getElementById('result')
let upload
const fields = $form.elements
for (let i = 0; i <= MAX_RESAMPLE; i++)
{
  fields.resample.add(new Option(String(i), String(i)))
}
for (const [name, value] of Object.entries(defaultOptions))
{
  fields.namedItem(name).value = value ?? ''
}

const $el = {
  cancel: document.getElementById('cancel'),
  fieldset: $form.querySelector('fieldset'),
  submit: document.querySelector('.form__submit > button[type=submit]'),
  fileUpload: document.getElementById('file-upload'),
  fileUploadInfo: document.getElementById('file-upload-info'),
  version: document.getElementById('version'),
}

const original = document.getElementById('original')
const comparison = document.getElementById('comparison')
const zoom = document.getElementById('zoom')
const statusText = document.getElementById('status')
const dropZone = document.getElementById('drop-zone')
const urls = []

function clearComparison()
{
  comparison.hidden = true
  original.replaceChildren()
  $result.replaceChildren()
  for (const url of urls) URL.revokeObjectURL(url)
  urls.length = 0
}

function selectFile(file)
{
  if ($el.submit.disabled) return
  if (file && !file.type.startsWith('image/'))
  {
    statusText.textContent = '이미지 파일을 선택해주세요.'
    return
  }
  clearComparison()
  statusText.textContent = ''
  upload = file
  $el.fileUploadInfo.textContent = file ? `${file.name} (${getByte(file.size)})` : ''
}

async function preview(source, alt)
{
  if (source instanceof HTMLCanvasElement) return source
  const img = new Image()
  img.alt = alt
  if (source instanceof Blob)
  {
    const url = URL.createObjectURL(source)
    urls.push(url)
    img.src = url
  }
  else img.src = source
  await img.decode()
  return img
}

function describe(image, bytes)
{
  const width = image.naturalWidth || image.width
  const height = image.naturalHeight || image.height
  return `${width} × ${height} · ${getByte(bytes)}`
}

async function compare(input, options)
{
  const start = performance.now()
  const output = await imageResize(input, options)
  $el.cancel.hidden = true
  const elapsed = performance.now() - start
  const [before, after] = await Promise.all([preview(input, '원본'), preview(output, '결과')])
  const isCanvas = output instanceof HTMLCanvasElement
  const encoded = isCanvas ? await canvasToBlob(output)
    : typeof output === 'string' ? await (await fetch(output)).blob() : output
  const reduction = (1 - encoded.size / input.size) * 100
  const change = reduction >= 0 ? '용량 감소' : '용량 증가'
  const basis = isCanvas ? ' · Canvas는 PNG로 저장한 크기 기준' : ''
  document.getElementById('metrics').textContent =
    `처리 시간 ${elapsed.toFixed(1)} ms · ${change} ${Math.abs(reduction).toFixed(1)}%${basis}`
  document.getElementById('original-info').textContent = describe(before, input.size)
  document.getElementById('result-info').textContent = describe(after, encoded.size)
  original.replaceChildren(before)
  $result.replaceChildren(after)
  zoom.value = '1'
  setZoom()
  comparison.hidden = false
}

function setZoom()
{
  comparison.style.setProperty('--zoom', `${Number(zoom.value) * 100}%`)
  original.scrollTo(0, 0)
  $result.scrollTo(0, 0)
}

async function onSubmitForm(event)
{
  event.preventDefault()
  if ($el.submit.disabled) return
  const { url, cropX, cropY, cropWidth, cropHeight, ...options } = Object.fromEntries(new FormData($form))
  if (cropX || cropY || cropWidth || cropHeight)
  {
    options.crop = { x: Number(cropX), y: Number(cropY), width: Number(cropWidth), height: Number(cropHeight) }
  }
  options.rotate = Number(options.rotate)
  options.flipX = !!options.flipX
  options.flipY = !!options.flipY
  if (options.maxBytes) options.maxBytes = Number(options.maxBytes)
  else delete options.maxBytes
  options.onProgress = fraction => {
    $el.submit.textContent = `처리 중 ${Math.round(fraction * 100)}%`
  }
  options.withoutEnlargement = options.withoutEnlargement === 'true'
  for (const key of ['width', 'height'])
  {
    if (!options[key].trim()) delete options[key]
  }
  clearComparison()
  statusText.textContent = ''
  const controller = new AbortController()
  options.signal = controller.signal
  $el.cancel.hidden = false
  $el.cancel.onclick = () => controller.abort()
  $el.submit.disabled = true
  $el.fieldset.disabled = true
  $el.submit.textContent = '처리 중…'
  try
  {
    if (!upload && !url.trim()) throw new Error('이미지 파일이나 주소를 입력해주세요.')
    const input = upload || await fetchImageData(url.trim(), options.signal)
    if (options.format === 'avif' || (options.format === 'original' && input.type === 'image/avif'))
    {
      options.avifEncoder = async (pixels, quality) => {
        const { default: encode } = await import('@jsquash/avif/encode.js')
        return encode(pixels, { quality: Math.round(quality * 100) })
      }
    }
    await compare(input, options)
  }
  catch (error)
  {
    clearComparison()
    statusText.textContent = options.signal.aborted ? '작업을 취소했습니다.' : `이미지 변환 실패 · ${error.message}`
  }
  finally
  {
    $el.cancel.hidden = true
    $el.cancel.onclick = null
    $el.fieldset.disabled = false
    $el.submit.disabled = false
    $el.submit.textContent = '이미지 변환'
  }
}

for (const [from, to] of [[original, $result], [$result, original]])
{
  from.addEventListener('scroll', () => {
    to.scrollLeft = from.scrollLeft
    to.scrollTop = from.scrollTop
  })
}
zoom.addEventListener('change', setZoom)
dropZone.addEventListener('dragover', event => {
  event.preventDefault()
  dropZone.classList.add('dragging')
})
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragging'))
dropZone.addEventListener('drop', event => {
  event.preventDefault()
  dropZone.classList.remove('dragging')
  const file = event.dataTransfer.files[0]
  if (file) selectFile(file)
})
fields.url.addEventListener('input', () => selectFile(null))
$form.addEventListener('submit', onSubmitForm)
$el.fileUpload.addEventListener('click', async () => {
  const file = await fileUploader()
  if (file) selectFile(file)
})
$el.version.textContent = version
