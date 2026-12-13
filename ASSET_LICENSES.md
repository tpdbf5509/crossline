# ASSET_LICENSES

게임 내 캐릭터, 장비, 차량, 일부 소품과 맵은 Three.js 기하로 직접 구성했다. 상용 게임 모델, 로고, 샘플 음원과 실존 학교 자료는 가져오지 않았다. 외부 가구 11종은 아래 0.1.4 항목에 수록했다. 외부 음원은 아직 쓰지 않았다. 배포용 폰트와 라이브러리 원문은 빌드 과정에서 apps/web/public/licenses.txt에 수록하며 dist/licenses.txt로 복사한다.

| 이름 | 원본 URL 또는 프로젝트 원본 | 제작자 | 라이선스 및 표기 | 사용 위치 | 수정 |
|---|---|---|---|---|---|
| Sky Court | 로컬 생성물, 외부 URL 없음 | 이 프로젝트용 OpenAI ImageGen | 생성 결과물, 별도 외부 에셋 표기 없음. 공개 전 이용 조건 재검토 | apps/web/public/campus.png | 원본 PNG |
| 모찌 일행과 장비 | apps/web/src/models.ts, weaponView.ts | 프로젝트 자체 제작 | 별도 외부 라이선스 없음 | 로비·인게임 | 직접 생성 |
| 맵 선택 SVG, 속도계, 속도선 | apps/web/src/arenaMenu.ts, style.css, apps/web/index.html | 프로젝트 자체 제작 | 별도 외부 라이선스 없음 | 로비·주행 HUD | 맵 데이터와 속도로 직접 생성 |
| 맵·가구·탈것 | apps/web/src/court.ts, vehicles.ts, view.ts | 프로젝트 자체 제작 | 동일 | 경기 | 직접 생성 |
| 효과음·배경음 | apps/web/src/audio.ts | 프로젝트 자체 합성 | 동일 | Web Audio API | 직접 합성 |
| 로고·아이콘 | apps/web/index.html, src/ui.ts | 프로젝트 자체 제작 | 동일 | UI | 직접 작성 |
| Barlow Condensed | https://github.com/jpt/barlow | The Barlow Project Authors | SIL OFL 1.1, 원문 및 저작권 유지 | style.css | Fontsource 배포본 |
| Black Han Sans | https://github.com/zesstype/Black-Han-Sans | The Black Han Sans Project Authors | SIL OFL 1.1, 원문 및 저작권 유지 | style.css | Fontsource 배포본 |
| Noto Sans KR | https://github.com/notofonts/noto-cjk | Google Inc. | SIL OFL 1.1, 원문 및 저작권 유지 | style.css | Fontsource 배포본 |
| Three.js 및 addons | https://github.com/mrdoob/three.js | three.js contributors | MIT, 저작권 및 허가문 유지 | 3D 렌더러 | npm 원본 |
| Rapier WASM | https://github.com/dimforge/rapier.js | Dimforge | Apache-2.0, 라이선스 유지 | 공유 물리 | npm 원본 |
| Supabase JS | https://github.com/supabase/supabase-js | Supabase | MIT, 저작권 및 허가문 유지 | 선택형 인증 | npm 원본 |

OFL 폰트는 웹 임베딩과 상업용 게임 동봉이 가능하다. 개별 폰트 단독 판매나 예약명 규정에 위반하는 개작은 금지된다. MIT와 Apache-2.0 의존성은 상업적 사용과 수정, 재배포 시 원문 고지 조건을 준수한다. 서버 및 개발 의존성은 package-lock.json 버전으로 설치하며 해당 패키지의 LICENSE를 보존한다. 소스 압축에는 node_modules가 들어가지 않는다. 원본과 정적 에셋 해시는 assets/manifest.json으로 검증한다. GLB/KTX2 및 신규 에셋 추가 시 원본·상업 이용·변형·웹 배포·재배포·저작자 표시 조건을 개별 확인해 등록해야 한다.

## 0.1.4 · 스카이 캠퍼스

Kenney의 [Furniture Kit](https://kenney.nl/assets/furniture-kit) 중 11개 GLB를 썼다. [배포 사본 1.2.2](https://registry.npmjs.org/cortico-world-coo-room-3d/-/cortico-world-coo-room-3d-1.2.2.tgz)의 web/models에 동봉된 [모델별 배포 범위 고지](assets/furniture/LICENSE.txt)를 확인했다. 같은 패키지의 코드나 다른 콘텐츠는 가져오지 않았다. 각 모델은 Kenney 제작, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)이며 웹 사용, 상업적 이용, 수정, 게임 내 재배포가 허용되고 저작자 표기는 의무가 아니다. 출처 추적을 위해 표기를 유지했다. 원본은 assets/furniture, 변환본은 apps/web/public에 보존했다. 아래 이름에는 .glb가 붙는다. 원본 메시의 정점 순서를 최적화하고 EXT_meshopt_compression으로 압축했다. 런타임에 크기, 위치, 방향과 재질을 조정했다.

| 모델 | 사용 위치 |
|---|---|
| bear | 교실 사물함과 휴게실 책장 위 인형 |
| chairModernCushion | 로비 안내데스크 |
| computerKeyboard | 교탁 및 안내데스크 |
| computerScreen | 교탁 및 안내데스크 |
| kitchenCoffeeMachine | 급식실 배식대 |
| lampRoundFloor | 휴게실 바닥 조명 |
| loungeChairRelax | 휴게실 안락의자 |
| loungeSofa | 휴게실 소파 |
| plantSmall2 | 복도 사물함, 교탁 및 식탁 위 화분 |
| pottedPlant | 로비와 서가 |
| speaker | 교실 전면 벽 스피커 |

| 종류 | 원본 및 제작자 | 허가 및 수정 | 프로젝트 내 사용 |
|---|---|---|---|
| 천장·창·가구·코트·수목·하늘·배지·게시물 | CROSSLINE 자체 제작 | 사용자 참조 이미지는 색과 건축 양식 참고용. 원본 이미지나 외부 게임 파일 미포함 | apps/web/src/campus |
| maple, terrazzo, masonry, canvas, grain, roughness | scripts/campus-art.mjs 자체 제작 | 512×512 절차 텍스처. 밉맵 및 Basis ETC1S로 변환 | apps/web/public/*.ktx2 |
| gltfpack / meshopt decoder | [Arseny Kapoulkine](https://github.com/zeux/meshoptimizer) | MIT, 배포 시 원문 유지. 원본 도구와 Three.js 동봉 디코더 사용 | 변환 스크립트, 브라우저 |
| Basis Universal | [Binomial LLC](https://github.com/BinomialLLC/basis_universal) | Apache-2.0, 원문 유지. 인코더와 Three.js 동봉 트랜스코더 사용 | 변환 스크립트, 정적 JS·WASM |
| pngjs | [pngjs contributors](https://github.com/pngjs/pngjs) | MIT. 개발용 패키지 원본 | 오프라인 텍스처 생성 |

렌더러가 쓰는 폰트·디코더와 CC0 고지는 빌드의 licenses.txt에 있다. 11개 원본, 11개 변환본, 6개 텍스처, 기존 로비 그림의 SHA-256을 assets/manifest.json에서 확인한다. Linux x64에서만 변환 도구가 필요하다. 저장소에 변환된 리소스가 있으므로 실행 시 다운로드 또는 재생성이 필요 없다.

Basis의 WASM 자체는 변경하지 않았다. apps/web/vite.config.ts에서 고정된 원본 해시를 확인하고 Emscripten JS 바인딩의 런타임 함수 생성 부분을 직접 호출로 바꾼다. 변환한 JS에 Apache-2.0과 수정 사실을 표시한다. 이 변경은 스크립트 임의 실행을 허용하지 않는 전용 서버 정책을 유지하기 위한 것이다.
