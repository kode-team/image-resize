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
  fields.reSample.add(new Option(String(i), String(i)))
}
for (const [name, value] of Object.entries(defaultOptions))
{
  fields.namedItem(name).value = value ?? ''
}

const $el = {
  submit: document.querySelector('.form__submit > button[type=submit]'),
  fileUpload: document.getElementById('file-upload'),
  fileUploadInfo: document.getElementById('file-upload-info'),
  version: document.getElementById('version'),
}

async function onClickFileUpload()
{
  const file = await fileUploader()
  if (!file) return
  upload = file
  $el.fileUploadInfo.innerText = `${file.name} (${getByte(file.size)})`
}

async function onSubmitForm(e)
{
  e.preventDefault()
  const { url, ...options } = Object.fromEntries(new FormData($form))
  const src = upload || url
  if (!src) return alert('이미지를 선택하거나 주소를 입력해주세요.')
  for (const key of ['width', 'height'])
  {
    if (!options[key].trim()) delete options[key]
  }

  processing(true)
  try
  {
    const res = await imageResize(src, options)
    completeResizeImage(options.outputType, res)
  }
  catch(e)
  {
    errorResizeImage(e)
  }
  finally
  {
    processing(false)
  }
}

function processing(sw)
{
  const $submit = $el.submit
  if (sw)
  {
    // on
    $submit.setAttribute('disabled', '')
    $submit.innerText = '처리중..'
  }
  else
  {
    // off
    $submit.removeAttribute('disabled')
    $submit.innerText = '이미지 변환'
  }
}

function completeResizeImage(outputType, res)
{
  $result.innerHTML = ''
  switch(outputType)
  {
    case 'base64':
    {
      const image = new Image()
      image.src = res
      $result.appendChild(image)
      break
    }
    case 'canvas':
      $result.appendChild(res)
      break
    case 'blob':
      console.log('RESULT:', res)
      break
  }
}
function errorResizeImage(e)
{
  console.error('[ERROR / IMAGE RESIZE]', e.message)
  alert(`Error resize: ${e.message}`)
}

// action
$form.addEventListener('submit', onSubmitForm)
$el.fileUpload.addEventListener('click', onClickFileUpload)
$el.version.innerText = version
