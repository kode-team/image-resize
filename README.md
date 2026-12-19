# image-resize

개인적으로 마음에 드는 이미지 리사이즈 도구를 못찾아서 이렇게 만들게 되었다.  
이 도구는 웹 브라우저에서 사용하는 `<canvas/>`엘리먼트를 사용하여 이미지 리사이즈 한다.


## Demo

데모를 통하여 이미지 url, 이미지 첨부파일을 리사이즈하는 모습을 볼 수 확인할 수 있다.

> https://kode-team.github.io/image-resize/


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

let res = await imageResize('image.jpg', {
  format: 'png',
  width: 640,
})
```

### Vanilla environment

```html
<script src="imageResize.umd.js"></script>

<script>
imageResize('image.jpg', { width: 640 }).then(src => {
  const image = new Image()
  image.src = src
  document.body.append(image)
})
</script>
```


## Source

사용하기 먼저 어떤 형식의 이미지 데이터를 지원하는지 확인해볼 필요가 있다.
지원하는 이미지 데이터의 형식은 다음과 같다.

- `String`: 이미지 url
- `File`: File 형식의 객체
- `Blob`: Blob 타입의 객체
- `HTMLCanvasElement`: canvas 엘리먼트


## Options

다음과 같은 옵션을 사용할 수 있다.

|    Name    |  Type  |    Default    | Description                                             |
|:----------:|:------:|:-------------:|:--------------------------------------------------------|
|   width    | number |     `320`     | 조절할 가로사이즈                                               |
|   height   | number |  `undefined`  | 조절할 세로 사이즈. 한쪽값이 있는쪽으로 기준이 되어 조절한다.                     |
|   format   | string |     `jpg`     | 출력할 포맷. `png,jpg,jpeg,webp`                                  |
| outputType | string |   `base64`    | 출력방식. `base64,canvas,blob`                              |
|  quality   | number |    `0.75`     | jpg 이미지일때의 이미지 퀄리티값                                     |
|  reSample  | number |      `2`      | 리샘플링 횟수. 수치가 높을수록 경계선이 부드러워지지만 처리속도는 느려진다. 최대 4까지 적용된다. |
|  sharpen   | number |      `0`      | 선명함의 강도                                                 |
|  bgColor   | string | `transparent` | 캔버스 배경색 (배경이 투명한 이미지를 사용하면 영향을 받을 수 있다.)                |

### 사이즈 값 조정

- 너비와 높이를 모두 생략하면 너비 320을 사용한다. 한 축만 양수이면 그 축을 기준으로 비율을 유지한다.
- 두 값이 모두 양수이면 더 큰 값을 기준으로 한다. 같으면 높이를 선택한다. 예를 들어 800×400 이미지에 너비 200, 높이 300을 지정하면 600×300이 된다.
- 0은 해당 축을 사용하지 않는다는 뜻이다. 두 값이 모두 0이면 원본 크기를 유지한다. 계산한 각 변은 최소 1픽셀이다.

### 입력 검증과 오류

너비와 높이는 0 이상의 정수, `reSample`은 0~4의 정수, `quality`와 `sharpen`은 0~1의 유한한 수를 사용한다.
이전 버전에서 잘못된 값을 0으로 변환하거나 범위 안으로 보정하던 경우에도 이제 Promise가 거부된다. 값이 없는 입력은 해당 옵션을 생략하거나 크기 옵션에 한해 0을 전달한다.

생성하는 중간 및 출력 캔버스는 각 변은 최대 32,767픽셀, 면적은 최대 268,435,456픽셀로 제한한다. 브라우저의 실제 한도는 더 낮을 수 있다.
원본 크기 이상인 중간 단계는 생략한다. 배경색은 출력 크기에서 한 번만 적용한다. 중간 캔버스가 너무 크면 `reSample` 또는 목표 크기를 줄인다. HTTP 요청, 이미지 디코딩, 워커 통신, 캔버스 생성 오류는 호출부에서 `try/catch`로 처리한다.

### 배경색

기본값으로 `transparent`로 설정되어있다.
투명한 배경 이미지에 배경색을 넣고싶다면 `#ffffff`같은 값으로 넣어주면 배경색이 들어가게 된다.


## Output

함수를 실행하고 반환해주는 데이터의 형식이다.
옵션에서 `outputType` 값에 맞는 형식으로 데이터가 리턴된다.

- `base64`: base64 형식의 문자
- `blob`: Blob 타입의 객체
- `canvas`: canvas 엘리먼트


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
