import { canvasToBlob, fetchImageData } from '../image-resize/libs/files.js'
import { version } from '../../package.json'
import { defaultOptions, MAX_RESAMPLE } from '../image-resize/libs/consts.js'
import imageResize from '../image-resize/index.js'
import { fileUploader, getByte } from './libs.js'
import lake from './lake.svg'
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
const $el = {
  cancel: document.getElementById('cancel'),
  panels: $form.querySelectorAll('fieldset'),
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
const previewImage = document.getElementById('preview')
const placeholder = document.getElementById('placeholder')
const dimensions = document.getElementById('dimensions')
const download = document.getElementById('download')
let previewURL
let sample

function updateSettings()
{
  const canvas = fields.outputType.value === 'canvas'
  fields.format.disabled = canvas
  fields.quality.disabled = canvas || fields.format.value === 'png'
  document.getElementById('quality-value').value = fields.quality.disabled
    ? '적용 안 함' : Math.round(fields.quality.value * 100) + '%'
  document.getElementById('fit-hint').textContent = {
    legacy: '두 값을 입력하면 큰 값이 기준이 됩니다. 같으면 높이를 따릅니다.',
    contain: '비율을 유지하며 지정한 너비와 높이 안에 맞춥니다.',
    cover: '비율을 유지하며 영역을 채우고 넘치는 부분은 중앙 기준으로 자릅니다.',
    fill: '원본 비율과 관계없이 입력한 너비와 높이에 맞춥니다.',
  }[fields.fit.value]
}

function resetSettings()
{
  for (const [name, value] of Object.entries(defaultOptions))
  {
    fields.namedItem(name).value = value ?? ''
  }
  for (const input of $form.querySelectorAll('[name^=crop]')) input.value = ''
  for (const details of $form.querySelectorAll('details')) details.open = false
  updateSettings()
}

function showSource(url, name)
{
  if (previewURL) URL.revokeObjectURL(previewURL)
  previewURL = url?.startsWith('blob:') ? url : null
  dimensions.textContent = ''
  $el.fileUploadInfo.textContent = name
  placeholder.hidden = !!url
  previewImage.hidden = !url
  if (url) previewImage.src = url
  else previewImage.removeAttribute('src')
}

previewImage.onload = () => {
  dimensions.textContent = `${previewImage.naturalWidth} × ${previewImage.naturalHeight} px`
}
previewImage.onerror = () => {
  statusText.textContent = '미리보기를 불러올 수 없습니다.'
}

async function sampleFile()
{
  if (sample) return sample
  const image = new Image()
  image.src = lake
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  canvas.getContext('2d').drawImage(image, 0, 0)
  sample = await canvasToBlob(canvas)
  return sample
}

function clearComparison()
{
  comparison.hidden = true
  download.removeAttribute('href')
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
  if (file)
  {
    fields.url.value = ''
    showSource(URL.createObjectURL(file), `${file.name} (${getByte(file.size)})`)
  }
  else if (fields.url.value.trim()) showSource(null, '')
  else showSource(lake, '샘플 · lake.png')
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
  const href = URL.createObjectURL(encoded)
  urls.push(href)
  download.href = href
  download.download = 'resized.' + encoded.type.split('/')[1].replace('jpeg', 'jpg')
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
  comparison.scrollIntoView({ block: 'nearest' })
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
  for (const panel of $el.panels) panel.disabled = true
  $el.submit.textContent = '처리 중…'
  try
  {
    const input = upload || await (url.trim() ? fetchImageData(url.trim(), options.signal) : sampleFile())
    if (url.trim()) showSource(URL.createObjectURL(input), 'URL 이미지 · ' + getByte(input.size))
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
    for (const panel of $el.panels) panel.disabled = false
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

document.getElementById('reset').addEventListener('click', resetSettings)
document.getElementById('sample').addEventListener('click', () => {
  fields.url.value = ''
  selectFile(null)
})
$form.addEventListener('input', updateSettings)
resetSettings()
selectFile(null)
