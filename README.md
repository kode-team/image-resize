# image-resize

[English](https://github.com/kode-team/image-resize/blob/main/README.en.md) · [데모](https://kode-team.github.io/image-resize/)

브라우저에서 Web Worker와 OffscreenCanvas로 이미지 크기를 조절한다. 기본 설정은 가로세로 비율을 유지한다. 런타임 패키지 의존성은 없다.

## 데모 사용법

이미지 주소를 입력하거나 파일 선택 영역에 이미지를 끌어 놓고 **이미지 변환**을 누른다. 선택한 파일이 우선이며 주소를 수정하면 선택이 해제된다. 화면 맞춤 상태에서 최대 8배까지 확대할 수 있다. 한쪽을 스크롤하면 다른 쪽도 따라 움직인다.

처리 시간은 `imageResize()` 호출부터 완료까지의 시간이다. 데모에서 URL을 가져오는 시간과 미리보기 생성 시간은 제외한다. 용량 감소율은 `(1 - 결과 바이트 / 원본 바이트) × 100`으로 계산한다. 결과가 더 크면 증가율로 표시한다. 데이터 URL은 인코딩된 이미지 파일 크기를 사용하고 캔버스는 PNG로 저장한 크기를 사용한다.

## 실행 환경

Chromium 161.0.8219.4(macOS arm64)에서 Playwright로 검증했다. Firefox와 Safari는 이번 검증에 포함하지 않았다. Node.js에서는 패키지 로딩과 타입을 검사했다. 실제 변환에는 브라우저 환경이 필요하다.

- 필수 API는 캔버스 2D 컨텍스트, createImageBitmap, ImageBitmap, HTMLCanvasElement, Blob, FileReader다.
- URL 입력은 fetch를 사용한다. 외부 서버가 CORS를 허용해야 한다. 워커에서는 문서 기준의 상대 경로를 사용하기 어려우므로 절대 URL을 권장한다.
- 캔버스 입력은 toBlob, 파일 출력은 convertToBlob, 캔버스 출력은 transferToImageBitmap을 사용한다. 교차 출처 이미지로 오염된 캔버스는 읽을 수 없다.

## Installation

`CLI`에서 설치할 프로젝트에서 다음과 같은 명령을 실행한다.

```
npm install image-resize
yarn add image-resize
bun add image-resize
```


## Usage

`import`로 함수를 불러서 비동기 방식으로 사용하면 된다.

### Module environment

```javascript
import imageResize from 'image-resize'

let res = await imageResize(new URL('image.jpg', document.baseURI).href, {
  format: 'png',
  width: 640,
})
```

### Vanilla environment

```html
<script src="imageResize.umd.js"></script>

<script>
imageResize(new URL('image.jpg', document.baseURI).href, { width: 640 }).then(src => {
  const image = new Image()
  image.src = src
  document.body.append(image)
})
</script>
```


## 입력과 오류 처리

아래 예제는 `<input type="file" accept="image/*">`과 이미지가 그려진 `<canvas>`가 있는 페이지에서 실행한다. 각 입력 예제는 독립적으로 사용할 수 있다.

```javascript
import imageResize from 'image-resize'

const input = document.querySelector('input[type=file]')
const canvas = document.querySelector('canvas')

async function preview(source) {
  try {
    const result = await imageResize(source, { width: 320, outputType: 'canvas' })
    document.body.append(result)
  } catch (error) {
    console.error('이미지 변환 실패', error.message)
  }
}

// URL
await preview(new URL('photo.jpg', document.baseURI).href)

// File
input.addEventListener('change', () => {
  if (input.files[0]) preview(input.files[0])
})

// HTMLCanvasElement
await preview(canvas)

// Blob
canvas.toBlob(blob => {
  if (blob) preview(blob)
}, 'image/png')
```

## Options

다음과 같은 옵션을 사용할 수 있다.

|    Name    |  Type  |    Default    | Description                                             |
|:----------:|:------:|:-------------:|:--------------------------------------------------------|
|   width    | number |     `320`     | 조절할 가로사이즈                                               |
|   height   | number |  `undefined`  | 조절할 세로 사이즈. 한쪽값이 있는쪽으로 기준이 되어 조절한다.                     |
|   format   | string |     `jpg`     | 출력할 포맷. `png,jpg,jpeg,webp,avif,original`                                  |
| outputType | string |   `base64`    | 출력방식. `base64,canvas,blob`                              |
|  quality   | number |    `0.75`     | JPEG·WebP 인코딩 품질(0~1)                                     |
|  resample  | number |      `2`      | 리샘플링 횟수. 수치가 높을수록 경계선이 부드러워지지만 처리속도는 느려진다. 최대 4까지 적용된다. |
| fit | string | `legacy` | legacy, contain, cover, fill 중 선택 |
| withoutEnlargement | boolean | `false` | 원본 또는 잘라낸 영역보다 크게 확대하지 않음 |
| crop | object | `undefined` | 원본 픽셀 영역 { x, y, width, height } |
| signal | AbortSignal | `undefined` | 입력 준비 또는 워커 처리 중 취소 |
|  sharpen   | number |      `0`      | 선명함의 강도                                                 |
|  bgColor   | string | `transparent` | 캔버스 배경색 (배경이 투명한 이미지를 사용하면 영향을 받을 수 있다.)                |

### 사이즈 값 조정

`fit`을 생략하거나 `legacy`로 지정하면 기존 규칙을 사용한다.

- 너비와 높이를 모두 생략하면 너비 320을 사용한다. 한 축만 양수이면 그 축을 기준으로 비율을 유지한다.
- 두 값이 모두 양수이면 더 큰 값을 기준으로 한다. 같으면 높이를 선택한다. 예를 들어 800×400 이미지에 너비 200, 높이 300을 지정하면 600×300이 된다.
- 0은 해당 축을 사용하지 않는다는 뜻이다. 두 값이 모두 0이면 원본 크기를 유지한다. 계산한 각 변은 최소 1픽셀이다.

너비와 높이가 모두 양수일 때 다음 세 가지 방식을 선택할 수 있다. 한 축만 지정하면 모두 해당 축에 맞춰 비율을 유지한다.

| fit | 동작 | 800×400 원본, 200×200 지정 |
| --- | --- | --- |
| contain | 비율을 유지하며 범위 안에 맞춘다. 여백을 추가하지 않는다. | 200×100 |
| cover | 중앙을 기준으로 잘라 지정한 크기를 채운다. | 200×200 |
| fill | 비율과 무관하게 두 축을 각각 맞춘다. | 200×200 |

`withoutEnlargement: true`이면 확대가 필요한 경우 결과가 목표보다 작아질 수 있다. fill은 각 축을 따로 제한한다. crop은 맞춤 처리 전에 적용한다. 왼쪽 위 기준 좌표는 0 이상의 정수, 너비와 높이는 양의 정수이며 영역 전체가 원본 안에 있어야 한다.

기존 `reSample` 옵션도 계속 지원한다. 두 이름을 함께 쓰면 `resample`을 우선한다.

### 새 입력 형식과 취소

HTMLImageElement, ImageBitmap, OffscreenCanvas도 직접 전달할 수 있다. 이미지 요소는 디코딩을 기다린다. 호출자가 넘긴 비트맵이나 캔버스는 닫거나 전송하지 않는다.

```js
const controller = new AbortController()
const task = imageResize(document.querySelector('img'), {
  width: 200, height: 200, fit: 'cover', withoutEnlargement: true,
  crop: { x: 0, y: 0, width: 400, height: 300 },
  resample: 2, signal: controller.signal, outputType: 'blob',
})
// 취소 버튼에서 controller.abort()를 호출한다.
try {
  const blob = await task
  console.log(blob.size)
} catch (error) {
  if (error.code !== 'ABORTED') throw error
}
```

취소하면 대기 중인 호출이 AbortError로 거부되고 실행 중인 워커가 종료된다. 브라우저가 이미 시작한 이미지 디코딩이나 캔버스 변환은 자체적으로 끝날 수 있다. 결과는 사용하지 않는다.

`error.code`로 옵션(INVALID_OPTIONS), 입력(INVALID_SOURCE), 미지원 환경(UNSUPPORTED), 요청(FETCH_FAILED), 디코딩(DECODE_FAILED), 크기 조절·영역 초과(RESIZE_FAILED), 출력(ENCODE_FAILED), 워커 통신(WORKER_FAILED), 취소(ABORTED)를 구분한다. TypeScript에서는 ResizeError와 ResizeErrorCode 타입을 사용할 수 있다.

### 입력 검증과 오류

너비와 높이는 0 이상의 정수, `resample`은 0~4의 정수, `quality`와 `sharpen`은 0~1의 유한한 수를 사용한다.
이전 버전에서 잘못된 값을 0으로 변환하거나 범위 안으로 보정하던 경우에도 이제 Promise가 거부된다. 값이 없는 입력은 해당 옵션을 생략하거나 크기 옵션에 한해 0을 전달한다.

생성하는 중간 및 출력 캔버스는 각 변은 최대 32,767픽셀, 면적은 최대 268,435,456픽셀로 제한한다. 브라우저의 실제 한도는 더 낮을 수 있다.
원본 크기 이상인 중간 단계는 생략한다. 배경색은 출력 크기에서 한 번만 적용한다. 중간 캔버스가 너무 크면 `resample` 또는 목표 크기를 줄인다. HTTP 요청, 이미지 디코딩, 워커 통신, 캔버스 생성 오류는 호출부에서 `try/catch`로 처리한다.

### 배경색

기본값으로 `transparent`로 설정되어있다.
투명한 배경 이미지에 배경색을 넣고싶다면 `#ffffff`같은 값으로 넣어주면 배경색이 들어가게 된다.


## Output

함수를 실행하고 반환해주는 데이터의 형식이다.
옵션에서 `outputType` 값에 맞는 형식으로 데이터가 리턴된다.

- `base64`: MIME 접두사를 포함하는 데이터 URL 문자열
- `blob`: Blob 타입의 객체
- `canvas`: canvas 엘리먼트


## 회전, 일괄 처리와 메타데이터

~~~js
const info = await imageResize.metadata(file)
console.log(info.width, info.height, info.type, info.size)

const results = await imageResize.batch([file, anotherFile], {
  width: 640, rotate: 90, flipX: true,
  outputType: 'blob', format: 'webp', maxBytes: 150000,
  onProgress: fraction => console.log(Math.round(fraction * 100)),
})
~~~

- JPEG의 EXIF 방향을 반영한 뒤 자르기와 크기 조절을 적용한다. rotate는 시계 방향 각도(0, 90, 180, 270)다. 90도와 270도에서는 출력 너비와 높이가 뒤바뀐다. 회전한 결과에 flipX(좌우), flipY(상하)를 적용한다.
- metadata는 방향이 반영된 원본 픽셀 크기와 파일 MIME 타입, 바이트 수를 돌려준다. 캔버스, 이미지 요소, 비트맵은 type과 size가 null이다. EXIF 태그 전체를 읽거나 복사하지 않는다.
- batch는 입력 순서대로 한 번에 한 장을 처리한다. 실패하거나 취소하면 남은 작업을 중단하고 Promise를 거부한다. onProgress는 0부터 1까지 단계별 진행률을 전달한다. 일괄 처리에서는 이미지마다 같은 가중치를 적용한다.
- `format: 'original'`은 URL, File, Blob의 파일 헤더를 확인하고 JPEG, PNG, WebP, AVIF 중 같은 형식으로 다시 인코딩한다. 형식을 식별할 수 없으면 UNSUPPORTED로 거부한다.
- maxBytes는 인코딩된 파일 크기의 상한(양의 정수)이다. JPEG, WebP, AVIF는 quality 이하에서 품질을 조절한다. PNG는 크기만 검사하며 canvas 출력에는 지정할 수 없다. 해상도를 유지하면서 제한에 맞추지 못하면 SIZE_LIMIT을 반환한다.

### AVIF와 대체 실행 경로

브라우저의 AVIF 인코더를 사용할 수 없으면 UNSUPPORTED를 반환한다. 이때 `npm install @jsquash/avif`로 선택형 인코더를 설치한 뒤 다음처럼 연결할 수 있다. 데모는 AVIF가 필요할 때 모듈을 불러온다.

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

Worker나 OffscreenCanvas가 없거나 워커 생성이 차단된 경우, 또는 AVIF 콜백을 사용하는 경우 메인 스레드에서 처리한다. 이 경로에서는 큰 이미지 작업 중 화면 응답이 늦어질 수 있다. OffscreenCanvas가 없으면 HTML 캔버스를 사용한다. createImageBitmap은 두 경로에서 모두 필요하다.

## TypeScript

```ts
import imageResize, { type Options, type Source } from 'image-resize'

async function convert(src: Source) {
  const options = { outputType: 'blob', format: 'webp' } satisfies Options
  const file = await imageResize(src, options) // Blob
  const url = await imageResize(src) // string
  const canvas = await imageResize(src, { outputType: 'canvas' }) // HTMLCanvasElement
  return { file, url, canvas }
}
```

출력 형식이 실행 중 결정되는 `Options` 변수는 가능한 결과의 유니온 타입을 반환한다.
CommonJS에서는 `const imageResize = require('image-resize')`로 불러온다. 이미지 변환은 브라우저 API가 있는 환경에서 실행한다.

## Development

Node.js 24와 npm, Bun 1.4.5를 기준으로 개발한다. 의존성 변경은 Bun으로 처리하고 `package.json`과 `bun.lock`을 함께 검토한다. CI에서는 잠금 파일 변경 없이 설치한다.

```sh
bun install --frozen-lockfile
bun run playwright install chromium --only-shell
bun run dev
```

| 명령 | 용도 |
| --- | --- |
| `bun run lint` | JavaScript 정적 분석 |
| `bun run test` | 단위, 브라우저, 모듈과 타입 검사 |
| `bun run build:demo` | GitHub Pages용 docs/ 갱신 |
| `bun run build:lib` | libs/에 ESM, UMD, CommonJS, 타입 선언과 소스맵 생성 |
| `bun run build` | 데모와 라이브러리 순서로 빌드 |
| `bun run preview` | 빌드된 데모 미리보기 |
| `bun run check:package` | 현재 libs/를 포함한 npm 압축 파일과 설치 결과 검증 |

### 배포 준비

`docs/`와 `libs/`는 Git으로 관리한다. 데모 배포 시 `docs/`를, 라이브러리 배포 시 `libs/`를 다시 빌드하고 이전 해시 파일 삭제까지 함께 커밋한다. npm에는 `libs/`와 패키지 메타데이터, README, LICENSE만 포함한다.

`npm pack`과 `npm publish`의 prepack 단계는 라이브러리를 다시 빌드하고 패키지 검사를 실행한다. 검사에서는 파일 목록, 압축 크기(100 KiB 이하), 소스맵, 오프라인 설치 후 import·require 및 타입 해석을 확인한다. 100 KiB는 현재 프로젝트의 용량 관리 기준이다. 버전과 변경 이력은 저장소의 `CHANGELOG.md`를 참고한다.
