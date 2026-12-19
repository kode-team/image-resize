# 변경 이력

## 1.5.0 (2026-12-19)

### 1.4.3에서 업데이트할 때

- `format`에 `image/jpeg`, `image/png`, `image/webp`를 사용할 수 있다. `image/jpg`도 JPEG로 처리한다.
- 1.4.3과 마찬가지로 숫자 옵션의 빈 문자열과 공백은 0으로 처리한다. 기본값을 사용하려면 해당 옵션을 생략한다.
- 잘못된 옵션을 자동 보정하던 일부 호출이 이제 Promise 거부로 끝난다. 너비와 높이는 0 이상의 정수, `resample`은 0~4의 정수, `quality`와 `sharpen`은 0~1의 수로 전달한다.
- 기존 `reSample`도 계속 사용할 수 있다. 두 이름을 함께 지정하면 `resample`을 우선한다.
- `fit`을 생략하면 기존 크기 계산 방식을 유지한다. 두 축이 모두 양수이면 더 큰 값을 기준으로 하고, 같으면 높이를 기준으로 한다.
- 이미지 변환에는 Web Worker와 OffscreenCanvas가 필요하다. 필수 API가 없는 환경에서는 `UNSUPPORTED` 오류를 반환한다.

### 추가 기능

- `fit`으로 비율을 유지하는 `contain`, 중앙을 자르는 `cover`, 두 축을 독립적으로 맞추는 `fill`을 선택할 수 있다.
- `crop`으로 원본 영역을 지정하고 `withoutEnlargement`로 확대를 방지할 수 있다.
- HTMLImageElement, ImageBitmap, OffscreenCanvas를 입력으로 지원한다.
- AbortSignal로 작업을 취소하고 `error.code`로 실패 원인을 구분할 수 있다.

### 이미지 처리 개선

- JPEG의 EXIF 방향을 반영한 뒤 자르기와 크기 조절을 적용한다.
- File과 Blob을 워커에서 직접 디코딩한다. 원본 크기 이상의 중간 확대 단계를 생략하고 사용이 끝난 비트맵과 캔버스를 해제한다.
- 자른 영역을 확대할 때 바깥쪽 색상이 섞이는 문제와 비율 계산 오차로 결과가 한 픽셀 작아지는 문제를 수정했다.
- 선명도 처리 시 원본 투명도를 유지하고 배경색은 최종 크기에서 한 번만 합성한다.

### 패키지와 데모

- TypeScript에서 `outputType`에 따라 반환 타입을 추론한다. `Source`, `Options`, `OutputType`, `OutputMap`, `ResizeError`, `ResizeErrorCode`를 공개한다.
- CommonJS 진입점을 `imageResize.cjs`로 분리하고 ESM, UMD, CommonJS 번들에 소스맵을 제공한다.
- 반응형 데모에 로컬 샘플, 파일 드롭, 원본과 결과의 동시 확대, 처리 시간과 용량 비교, 결과 저장 기능을 추가했다.

## 버전 관리

기존 호출과 호환되지 않는 변경은 메이저, 호환되는 기능 추가는 마이너, 호환되는 오류 수정은 패치 버전에 반영한다. 출시할 때 버전과 날짜를 기록하고 `package.json`의 버전을 맞춘다.
