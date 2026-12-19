# image-resize 작업 가이드

브라우저에서 이미지 비율을 유지하며 크기를 조절하는 JavaScript 라이브러리다. 기본 내보내기는 `imageResize(src, options?)` 하나다. 함수의 batch와 metadata 메서드도 함께 검증한다. 런타임 패키지 의존성은 없으며 Web Worker, OffscreenCanvas, createImageBitmap 등 브라우저 API를 사용한다. Bun은 개발 및 빌드에 사용한다.

## 작업 위치

| 작업 | 먼저 읽을 파일 |
| --- | --- |
| 공개 API, 입력 검증, 워커 수명 | `src/image-resize/index.js`, `src/image-resize/libs/checks.js` |
| 옵션 기본값과 메시지 이름 | `src/image-resize/libs/consts.js` |
| 크기 계산, 단계별 축소 | `src/image-resize/libs/numbers.js`, `src/image-resize/libs/canvas.js` |
| 파일 변환, 선명도, 인코딩 | `src/image-resize/libs/`의 `files.js`, `filter-sharpen.js`, `output.js` |
| 사용 예시와 타입 | `README.md`, 루트 `types.d.ts`와 `types.d.cts` |
| 데모 UI | `src/demo/index.html`, `index.js`, `index.css`, `libs.js` |

공개 옵션을 바꾸면 기본값, 정규화, 워커 처리, 진입점 JSDoc, 타입 선언, README와 데모 폼을 함께 확인한다. 개선 작업은 [TODO.md](./TODO.md)의 단계와 ID를 참고하고, 검증이 끝난 항목만 체크한다.

## 코드 컨벤션

- **파일 형식** — `.editorconfig`에 따라 UTF-8, LF, 공백 2칸 들여쓰기, 파일 끝 개행을 사용한다. Markdown을 제외하고 줄 끝 공백을 제거한다.
- **JavaScript** — 문자열은 작은따옴표를 사용하고 문장 끝 세미콜론은 생략한다. 재할당이 없으면 `const`, 재할당이 필요하면 `let`을 쓴다. 여러 줄 객체와 배열의 마지막 항목에도 쉼표를 붙인다.
- **중괄호** — 함수 선언과 여러 줄 제어문은 여는 중괄호를 다음 줄에 둔다. 화살표 함수는 `=> {`처럼 같은 줄에 둔다. 짧은 조기 반환은 `if (!value) return`처럼 한 줄로 쓸 수 있다.
- **이름** — 함수와 변수는 camelCase, 여러 단어로 된 JS 파일은 `filter-sharpen.js`처럼 kebab-case로 쓴다. 워커 메시지 이름은 `WORKER_MESSAGE.START` 형식을 따른다. 기존 공개 옵션의 철자와 대소문자는 유지한다.
- **모듈과 타입** — ES 모듈을 사용하고 상대 경로 import에 `.js` 확장자를 적는다. 공개 함수의 JSDoc에 매개변수, 선택 여부, 반환 타입을 기록하고 루트 `types.d.ts`와 `types.d.cts`와 맞춘다.
- **데모 CSS** — 선택자와 같은 줄에 여는 중괄호를 두고 속성마다 한 줄씩 작성한다. 선언 끝에 세미콜론을 붙이고 공통 색상과 크기는 기존 CSS 변수를 우선 사용한다.
- **수정 범위** — 변경한 코드에 위 규칙을 적용한다. 관련 없는 코드의 일괄 포맷 변경은 피한다.

## 호출 흐름

워커와 메인 스레드는 `src/image-resize/libs/process.js`를 공유한다. Worker 또는 OffscreenCanvas 부재, 워커 생성 실패, AVIF 콜백 사용 시 메인 스레드에서 처리한다. 진행률과 인코더 콜백은 워커로 전송하지 않는다. 데모 전용 AVIF 인코더는 동적으로 로드한다. 인코더 변경 시 public/avif-notices.txt도 확인한다.

1. 메인 스레드에서 옵션, 브라우저 API, 입력을 검사하고 캔버스 입력을 Blob으로 변환한 뒤 호출마다 Vite의 `?worker&inline`으로 번들된 워커를 생성한다. 입력은 문자열, File, Blob, HTMLCanvasElement, HTMLImageElement, ImageBitmap, OffscreenCanvas다. 새 이미지 입력은 복제한 비트맵만 전송한다. AbortSignal은 메인 스레드에서 처리한다. 입력과 옵션을 `START` 메시지로 보낸다.
2. 워커는 문자열을 fetch로 읽는다. 외부 URL은 CORS 허용 여부를 확인한다. File과 Blob은 createImageBitmap에 직접 전달한다.
3. 워커의 `libs/canvas.js`가 OffscreenCanvas를 직접 생성한다. 첫 그리기 후 입력 비트맵을 닫고, 중간 캔버스는 다음 단계에서 사용한 직후 너비를 0으로 설정한다. 메인 스레드도 출력 비트맵을 그린 뒤 닫는다.
4. 워커는 크기 계산 → 리샘플링 → 회전·반전 → 선택적 선명도 필터 → 출력 순으로 처리한다. `END` 수신 시 메인 스레드는 데이터 URL 문자열 또는 Blob을 그대로 반환하고 ImageBitmap은 HTMLCanvasElement로 그려 반환한다. `ERROR` 메시지는 Promise 거부로 이어진다.

## 실제 옵션 동작

- 옵션 생략 시 너비 320을 기준으로 높이를 계산한다. 라이브러리와 데모는 `defaultOptions`를 공유하며 높이 기본값은 `undefined`다. 나머지 기본값은 `format: 'jpg'`, `outputType: 'base64'`, `quality: 0.75`, `resample: 2`, `sharpen: 0`, `bgColor: 'transparent'`다.
- 기본 fit(legacy)에서 양수인 한 축만 지정하면 해당 축에 맞춘다. 두 축이 모두 양수면 숫자가 더 큰 축을 선택하고 동률이면 높이를 선택한다. 지정한 사각형을 벗어나거나 원본보다 커질 수 있다. 계산한 각 변은 최소 1픽셀이다. 동작 변경 전 호환성을 확인한다.
- crop을 먼저 적용하고 fit과 withoutEnlargement를 적용한다. resample(기존 reSample도 허용)은 0~4의 정수다. 목표 크기의 2ⁿ배부터 시작하되 원본 이상인 중간 단계는 건너뛴다. 배경색은 마지막 단계에 한 번 적용한다.
- jpg, png, webp 형식과 quality는 base64 및 blob 인코딩에 사용한다. canvas 출력은 인코딩을 건너뛴다.

## 실행 및 검증

`bun run lint`로 JavaScript 정적 분석을 실행한다. ESLint 설정은 `eslint.config.js`에 있으며 생성물인 루트 `docs/`와 `libs/`는 검사에서 제외한다. 중괄호 위치와 명명 규칙은 리뷰에서도 확인한다.

에이전트가 작성하는 모든 테스트 코드는 프로젝트 루트의 `test/` 디렉터리에 저장한다. 디렉터리가 없으면 테스트를 작성할 때 생성한다.

루트에서 `bun install --frozen-lockfile`로 의존성을 설치하고 `bun run dev`로 데모를 실행한다. 서버 설정은 `.env`와 `vite.config/vite.docs.js`를 참고한다. 데모는 소스를 직접 가져오므로 패키지 진입점까지 검증하려면 별도 확인이 필요하다.

**빌드 주의** — `bun run build:demo`는 `docs/`, `bun run build:lib`는 `libs/`를 각각 비우고 생성한다. `bun run build`는 둘 다 실행한다. 두 디렉터리는 Git으로 추적하며 배포할 때 해당 산출물과 삭제된 이전 파일을 함께 반영한다. 작업 중 기존 산출물을 보존하려면 임시 디렉터리에서 빌드하는 `bun run test`를 사용한다.

- Node.js 24, npm과 Bun 1.4.5가 기준이다. 의존성 변경에는 Bun을 사용하고 `bun.lock`을 함께 관리한다.
- 라이브러리 빌드 후 `bun run check:package`로 압축 파일을 검사한다. npm prepack에서도 빌드와 검사를 실행한다. 패키지 파일명은 `imageResize.es.js`, `imageResize.umd.js`, `imageResize.cjs`다. 버전 정책은 `CHANGELOG.md`를 따른다.
- Node.js와 Bun을 설치하고 최초 1회 `bun run playwright install chromium --only-shell`을 실행한다. `bun run test`로 단위 테스트, 임시 번들의 ESM 로딩과 TypeScript 타입 검사, Chromium 통합 테스트를 실행한다. `bun test`만 실행하면 브라우저와 패키지 검증이 빠진다. 벤치마크는 `bun run bench`로 실행한다. [측정 기준](test/README.md)을 참고한다.
- 크기 계산을 수정할 때 800×400 원본 기준으로 옵션 생략 → 320×160, 너비 200만 지정 → 200×100, 너비 200과 높이 300 지정 → 600×300을 현재 동작의 비교 기준으로 사용한다.
- 브라우저에서 투명 PNG와 JPEG를 넣고 결과 크기, 배경색, 선명도, 데이터 URL 접두사, Blob.type, 캔버스 반환을 확인한다. 실패 경로는 잘못된 입력과 읽을 수 없는 URL로 검증한다. 워커를 생성한 경우 성공과 실패 모두 finally에서 한 번만 종료하는지 확인한다.
