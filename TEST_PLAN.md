# 검증 계획

## 0.1.10 · 체력과 산탄 판정

1. `npm test`로 시작·리스폰 체력 100, 일반 몸통 처치 시간, 저격총 직접 헤드샷과 몸통, 9개의 서로 다른 판정, 합산 피해와 점수, 거리 감쇠, 벽, 재발사 간격, 개인 연습을 검증한다.
2. `npm run build:cloud` 후 서버 미설정 상태에서 `BROWSER_WAIT_MS=80000 node --import tsx tests/e2e/practice.ts --cloud`로 HUD와 장비별 탄약 소비를 확인한다.
3. 로컬 Caddy를 설치하고 `node --import tsx tests/load/run.ts 20 60 --warm --round --gateway --auth --balance`로 저격총 8명과 산탄총 12명을 두 방에 배치한다. 발사 수는 발사자 본인이 받은 이벤트로 집계한다. 방별 결과 일치, 끊김, 틱 처리 시간과 실측 주기를 확인한다. 같은 명령에 `--profile`을 추가하면 발사 처리 시간과 가장 느린 틱의 구간별 비용을 기록한다.

## 0.1.9 · 클라우드 클라이언트

- `npm run build:cloud` 후 `node --import tsx tests/e2e/practice.ts --cloud`로 미연결 안내, 외부 소켓 0건 및 사격장 입장·복귀를 검사한다. `node tests/e2e/stage.ts`는 임시 디렉터리에서 설정 누락·부분 입력·평문·정상 조합을 검사한다.
- CADDY_BIN과 CHROMIUM을 설정한 뒤 `npm run test:custom -- --gateway --auth --cloud`를 실행하고 이어서 --five를 추가해 반복한다. 연결된 시험용 설정을 사용하며 JS 및 API는 각각 별도 출처다. `npm run test:auth -- --gateway`는 로컬 JWKS와 DB 권한 검사, 잘못된 재화 쓰기 권한 거부를 포함한다. 실회원과 실서비스를 사용하지 않는다.
- 패키지의 tests/e2e/release.ts 시험은 잘못된 운영 환경에서 --check 실패를 먼저 확인한 뒤 독립 프로세스의 WSS로 검증한다. [결과](docs/measurements/cloud-0.1.9.txt)와 [회귀 시험](docs/measurements/regression-0.1.9.txt)을 참고한다.

## 0.1.8 · 계정 연결과 커스텀 경기

- `npm test`에 별도 프로세스의 인증 회귀 시험이 포함된다. `npm run test:auth -- --gateway`는 동일한 시나리오를 Caddy의 HTTPS·WSS로 실행한다. 미입력 만료, DB에서 철회된 세션의 갱신·API 거부, 다른 사용자·세션 갱신과 동일 토큰 재전송 거부, 중복 입장, 방장 승계, 재접속, 기록 및 비공개 보상 제외를 확인한다. 5초 카운트다운 후 결과 검증을 위해 시험 코드에서 남은 시간을 2틱으로 설정한다.
- CADDY_BIN과 CHROMIUM을 지정하고 `npm run test:custom -- --gateway --auth` 및 `npm run test:custom -- --gateway --auth --five`를 순서대로 실행한다. 두 Chromium 컨텍스트에서 로그인과 초대, 갱신 확인, 팀 교환, 일시 정지, 재접속 및 방장 승계를 검사한다. 브라우저는 SDK를 사용하고 가입·갱신 HTTP 응답은 Playwright에서 재현한다. JWT보다 1초 늦은 SDK 만료 시각도 검사한다. 렌더링 반복은 제한되므로 FPS 시험과 분리한다.
- `npm run load:gateway -- --auth`로 두 방에서 실제 시간 60초 경기를 진행한다. 가상 참가자 20명이 같은 시간대에 서명된 토큰을 갱신한다. 각 방 전원 결과 일치, 두 경기와 참가자 20명 저장, 비공개 재화 및 정산 기록 0건을 검사한다.
- 테스트의 JOSE 서명 키, JWKS와 auth.users·auth.sessions는 매번 새로 만든다. 실제 SQL 스키마를 PGlite에 적용하고 단일 DB 연결의 트랜잭션을 직렬화한다. 원격 PostgreSQL의 동시성, 네트워크 장애와 Supabase 실계정은 별도 검증한다.

## 0.1.7 · Caddy 루프백과 독립 실행 시험

1. `npm run build`, `npm run build:practice`, `npm test`로 양쪽 빌드와 단위·통합 시험을 확인한다. `node --import tsx tests/load/encoding.ts`는 같은 기준 프레임 공유가 직렬화에 미치는 영향만 측정한다.
2. Caddy 2를 PATH에 두거나 CADDY_BIN에 실행 파일 절대 경로를 지정한다. `npm run load:gateway`로 5대5 두 방, `node --import tsx tests/load/run.ts 4 60 --warm --round --gateway`로 2대2를 순서대로 검사한다. 테스트에는 사설 루프백 인증서와 Caddy를 사용하며 OS의 신뢰 목록은 바꾸지 않는다.
3. `npm run test:custom -- --gateway`와 `npm run test:custom -- --gateway --five`로 HTTPS 프론트와 별도 WSS 출처를 검증한다. Chromium 테스트 프로세스에서만 검증된 로컬 서버 공개키를 허용한다. Vercel 예시의 보안 헤더를 적용하고 두 브라우저 컨텍스트와 추가 가상 참가자로 확인한다. 연속 3D 렌더링은 이 시험에서 제외한다.
4. `npm run package:server`로 압축하고 별도 디렉터리에 풀어 [서버 설치](deploy/README.md)를 따른다. 직접 실행한 서버를 종료한 뒤 원본 프로젝트 루트에서 `node --import tsx tests/e2e/release.ts /path/to/extracted-server`로 실행을 확인한다. 여기에는 해당 시험을 위해 직접 생성한 신뢰할 수 있는 압축본만 사용한다.

## 0.1.6 · 독립 서버와 친구 경기

1. Node 24, OpenSSL, Chromium 환경에서 `npm ci`, `npm run build`, `npm run build:practice`, `npm test`를 실행한다. dedicated.test.ts는 일회성 메모리 인증서로 로컬 HTTPS·WSS 연결을 검증한다. 실제 인증서와 계정은 사용하지 않는다.
2. `npm run test:custom`, `npm run test:custom -- --five`로 서로 다른 웹과 게임 출처의 브라우저 대기실을 검증한다. Chromium의 연속 3D 렌더링은 멈추고 실제 UI, 타이머와 소켓을 사용한다. 관전 및 감독 권한과 정원은 별도 통합 시험으로 검사한다.
3. `npm run lifecycle`로 방 40회 해제와 5·30·59·61초 재접속 경계를 검사한다. `npm run load:custom`과 `node --import tsx tests/load/run.ts 4 60 --warm --round`로 서버 시계 조정 없이 1분 제한 경기를 진행한다. 5초 대기 후 60초 제한으로 전원 결과 도착까지 측정하고 90초를 넘으면 실패한다. 각 방 참가자 전원의 결과 일치를 확인한다. rooms.test.ts 빠른 통합 시험은 종료 직전에 남은 시간을 5틱으로 줄인다.
4. `node --import tsx tests/load/run.ts 20 35 --warm --custom --profile`로 긴 틱의 처리 시간을 조사한다. 실제 VM에서 Caddy 검증과 인증서 발급, systemd 재시작, 별도 네트워크의 실사용자 및 장시간 안정성 검증이 남아 있다.

## 0.1.5 · 연결 감시와 캠퍼스 그래픽 회귀

1. Node 24 이상에서 `npm run build`, `npm test` 후 `node --import tsx tests/e2e/stall.ts`를 실행한다. 서버 루프백 3003을 사용한다. 경기 렌더 콜백을 정지하고 입력 타이머 직전 로컬 테스트 요청으로 메인 스레드만 12.5초 차단한다. 실제 시계와 WebSocket을 사용한다. 열린 연결, 마우스 잠금, 서버에서 확인된 이동을 검사한다.
2. 같은 시험에서 기존 연결의 서버 발신 게임 메시지를 막고 제어 프레임은 그대로 둔다. 한 번만 재접속하는지, 같은 방·좌석·플레이어와 교체된 세션 증명, 재개 후 이동을 확인한다. 별도 루프백 접속은 pong을 보내지 않아 서버가 정리해야 한다. 모든 소켓과 브라우저를 종료한다.
3. `BROWSER_SOFTWARE=1 BROWSER_WAIT_MS=95000 npm run e2e`로 연속 WebGL 조작을 검사한다. 이때 SINGLE_FRAME 옵션은 사용하지 않는다.
4. `npm run build:practice` 후 `WIDTH=1152 SHOTS=test-results/campus-015 node tests/e2e/campus.mjs arrival court class hall window > test-results/survey-015.txt`를 실행한다. `node tests/e2e/compare-campus.mjs test-results/campus-015 test-results/survey-015.txt`로 0.1.4와 비교한다. 5장 모두 그리기 호출 수가 늘지 않고 삼각형이 최소 20% 줄었는지, RGB 중 한 채널이라도 10/255 초과로 달라진 픽셀이 1% 미만인지 검사한다. 이번 변경의 국소 회귀 기준이다. 렌더러가 다르거나 디자인이 바뀌면 차이 원인을 시각적으로 검토한다.
5. `BROWSER_WAIT_MS=480000 node --import tsx tests/e2e/frames.ts`로 6프레임 준비 후 100프레임을 측정한다. 실제 GPU 시험은 `BROWSER_NATIVE=1`로 SwiftShader 강제를 해제한다. 알려진 소프트웨어 렌더러와 식별 불가 결과는 하드웨어 검증에서 제외한다. FRAME_SAMPLES는 5~10000이며 100 미만에서는 하위 1%와 P99를 보고하지 않는다. 서버 루프백 3002를 사용한다. 속도 비교 시에는 동일 장비에서 다른 브라우저와 부하 시험을 중지한다.

6. `npm run network`로 9개 지연·누락 조합을 검사한다. 기록을 확인할 때 `node scripts/stability-report.mjs ../CROSSLINE-Stability-0.1.5.html`로 저장된 PNG, 네트워크·지연·프레임 측정치를 포함한 단일 HTML 파일을 생성한다. 기존 파일을 덮어쓰지 않으므로 비어 있는 출력 경로를 사용한다. `node tests/e2e/report.mjs ../CROSSLINE-Stability-0.1.5.html`로 장면별 이미지 디코딩, 슬라이더, 누락률 선택, 프레임 그래프와 모바일 너비를 검증한다.

## 0.1.3 주행·표시 지연
1. npm test로 tests/unit/road.test.ts의 11개 시험과 기존 회귀를 실행한다. 10대 동시 시험은 훈련용 전체 차종을 한 방에 배치하고 운전자 10명에게 640틱 동안 입력을 보낸다. 실제 공개 방의 차량 수는 맵과 모드에 따라 달라진다.
2. 두 빌드 후 아래의 브라우저 명령 3개로 실제 서버 연결, 개인 연습판의 맵 선택과 저장, 탑승과 전후진 HUD를 검사한다. 5개 맵의 표적·차량 배치는 별도 시뮬레이션으로 확인한다.
3. npm run network는 RTT 30·80·150ms, 편도 지터 ±12ms, 양방향 앱 메시지 누락 확률 0·1·3% 조합이다. 순서를 유지하고 320틱 입력 후 19틱 동안 표시를 계속한다. 각 시나리오에서 수신 100프레임 초과, 확인 순번 300 초과, 기준 프레임 누락 0, 같은 표시 시각에서 보정 직전·직후 수평 위치 차 1mm 미만이 조건이다. 실제 TCP 재전송은 포함하지 않는다.
4. npm run load -- 20 45 후 npm run load -- 20 120 --profile로 추가 측정한다. 후자는 벤치마크 자식 프로세스에서만 방별 경과 시간, 호출 스레드 CPU, 스냅샷 틱 여부와 GC 시간 겹침을 모은다. 느린 12개 틱의 playerMs에는 moveMs가 포함된다. 목표 업데이트 이후 이력과 스냅샷을 기록하는 historyAndSnapshotMs에는 바이너리 WebSocket 전송 호출의 동기 구간 binarySendMs가 포함된다. 이후 비동기 네트워크 대기 시간은 제외된다. 계측 비용을 포함하므로 일반 시험과 구별한다.
5. 전용 서버 시작 비교는 새 프로세스에서 npm run load -- 20 20, npm run load -- 20 20 --warm, 같은 --warm 시험, 기본 시험 순으로 한다. 벤치마크 기본값은 준비하지 않은 상태를 유지한다. --warm으로 실행하면 실제 npm start와 같은 물리·직렬화 초기화를 적용하고 warmupMs를 기록한다. delays는 예약 시각에서 틱이 시작될 때까지의 지연, times는 틱 자체의 처리 시간이다. 최종 장기 비교는 npm run load -- 20 120 --warm으로 실행한다.

## 0.1.2 회귀
- npm test에서 마우스 축·조향 회전 경계, 평지 왕복, 연습판 틱별 이동, 볼트·펌프와 발사 간격을 확인한다.
- npm run build 후 npm run e2e로 실제 서버 연결과 확대 중앙 픽셀을 검사한다. npm run build:practice 후 node --import tsx tests/e2e/practice.ts로 감도 저장과 단독 연습을 확인한다.
- node tests/e2e/motion.mjs로 연습 번들의 시간만 제어해 탑승·회전·하차와 두 발사 동작을 test-results에 캡처한다. 입력은 합성 이벤트다. 이 시험은 실제 FPS를 측정하지 않는다. 브라우저 콜백을 구분하므로 번들 생성 방식 변경 시 시험 장치도 점검해야 한다.

원문 §19 모든 행과 총괄 지시서 §13이 승인 기준이다. 기능별 정방향과 잘못된 입력을 함께 확인한다. 계정 생성부터 게스트 전환, RLS, JWT, 구매, 정산, 관리자 권한까지 격리 DB에서 수행한다. 재현 가능한 가상 부하와 실 브라우저, 실사용자를 구분한다. 1/2/5/10/20명, 두 방 30분, RTT 30/80/150ms·손실 0/1/3%·지터, 5/30/59/61초 재접속, 동시 폭발·차량·파괴, 24시간 수명 반복, 저사양 1080p와 최대 효과를 별도 검증한다. 평균과 꼬리 지연, 초과율, 틱 지연, RTT, 송수신량, CPU, RAM, 객체 수, DB 요청, FPS와 1% low를 기록한다. 미실시와 실패는 통과에 포함하지 않는다.

## 재현 명령과 통과 조건

| 명령 | 실제 범위 |
|---|---|
| npm ci && npm run build | TypeScript 엄격 검사, 제3자 라이선스·배경 해시, 정적 번들 |
| npm test | 0.1.3 단위·소켓·보안 회귀 59건. 공개 5v5는 가상 소켓 10개, 기본 50점 대신 커스텀 5점, 10명에게 동일 결과 확인. 격리 PGlite와 임시 서명키 사용 |
| npm run e2e | 로컬 3001, headless Chromium, 1152×720. 로비·무기고·사격장 실제 마우스 잠금, 일반·저격 조준 화면 중앙 픽셀 및 정렬, 서버 입력·위치·탄약·장전·교체·메뉴 복귀 확인 |
| npm run lifecycle | 방 40회 생성·정리 및 실제 5/30/59/61초 소켓 복구 시험 |
| npm run network | 9가지 순서 보존 지연 ±12ms 및 앱 메시지 누락. TCP 재전송을 대체하지 않음 |
| sh scripts/bench.sh 120 | 1/2/5/10명 각 10초, 20명 120초. docs/measurements/load-N.json을 갱신하므로 기존 보고서는 먼저 보관 |
| npm run load -- 20 1800 | 테스트 프로세스에서만 경기 시간과 점수 상한을 늘리고 30분 경과를 측정. 1600MB RSS 가드가 작동하면 실패 |
| node --import tsx tests/e2e/frames.ts | 로컬 3002, Chromium SwiftShader, 6프레임 준비 후 100회 관측. GPU 장비의 정식 벤치마크는 별도 |
| npm run scan | Git 추적·미추적 후보, 무시 규칙, 현재 dist의 키 이름과 비밀 패턴 점검. 전체 Git 이력이나 임의 형식의 비밀을 검증하는 도구는 아님 |

실패 시 로그에 인증값이나 토큰이 포함되지 않도록 하고 같은 입력을 재현한다. docs/measurements/는 조건별 결과다. 추적표의 테스트 열은 근거 또는 후속 실행 대상이며 상태가 검증 완료인 행만 범위 내 통과를 의미한다. 초기 무기 행은 서버 명중 및 소모 시험이다. 무기별 애니메이션·밸런스·사용감은 별도 승인 기준으로 남아 있다.

## 조준 화면 회귀
- `tests/unit/aim.test.ts`에서 모든 기본 장비의 중심선을 검사한다. 조준경이 있는 7종은 반동 0과 최대값에서 투영된 개구 반지름의 94% 지점이 비어 있고 116% 지점에는 테두리가 있는지 각각 24방향으로 검사한다.
- 브라우저 시험은 맑은 낮 사격장의 같은 시작 위치에서 우클릭 후 중앙 28×28픽셀의 밝은 영역을 측정한다. 중앙 표적의 밝은 얼굴이 있는 이 장면에서만 25%를 하한으로 사용한다. 화면을 덮던 불투명한 원판이 돌아오면 조준점만 보여서 실패한다.
- 수동 확인은 사격장 시작 위치에서 1번, 3번을 차례로 고른 뒤 우클릭한다. 확대된 표적과 중앙 조준점, 장전 중 조준 해제, 장전 후 우클릭 유지 시 복귀를 확인한다.

## 미실시
- 실제 저사양 GPU 1080p, 고품질/최대 파티클, 24시간 누수, 2방 최대 차량·폭발·파괴 조합, 통신사 네트워크와 한국 리전 VM, 실제 사람 10명·20명.
- 6개 모드 전체의 무승부·중도 이탈, 모든 맵과 날씨의 조합, 키 충돌 및 옵션 저장 브라우저 매트릭스.
- 실 Supabase 인증과 RLS, 게스트 계정 전환, OAuth 리디렉션, 관리자 거부·감사, 외부 DB 장애 복구와 재시작 후 중복 방지, HTTPS/WSS 및 프록시.

### 0.1.4 캠퍼스 회귀

- npm test에서 양쪽 계단 왕복, 네 방과 코트 출입, 가시성, 파괴 인덱스, 반사 맵 해제, GLB 확장과 KTX2 밉 수를 검사한다. 기존 5대5와 5개 맵의 목표·주차 위치 검사를 같이 수행한다.
- npm run build:practice 후 node tests/e2e/campus.mjs를 실행한다. 출력은 test-results/campus에 저장한다. WIDTH로 뷰포트 너비, SHOTS로 경로, BUILD_DIR로 이전 빌드를 지정한다. 선택적으로 class hall court 같은 장면 이름을 나열한다. 브라우저 자동화에서만 렌더 직전 시점을 바꾼다. lobby와 spawn에는 시점을 덮어쓰지 않는다. 실제 물리 경로는 별도 검사한다. 정지 화면 측정값은 평균 FPS가 아니다.
- 전용 서버 시험은 npm run build 후 npm run e2e로 실행한다. 정적판은 node --import tsx tests/e2e/practice.ts 및 node tests/e2e/motion.mjs로 실행한다. GPU가 없는 환경은 BROWSER_WAIT_MS로 Playwright의 대기 상한만 늘릴 수 있다.
- 별도 프로세스에서 node --import tsx tests/load/run.ts 20 120 --warm을 실행한다. 단위는 20명, 120초이고 동시에 두 방을 사용한다.
- 로컬 CPU 진단은 BROWSER_WAIT_MS=90000 BROWSER_SOFTWARE=1 BROWSER_SINGLE_FRAME=1 node --import tsx tests/e2e/run.ts로 재현한다. SOFTWARE는 브라우저 설정에 60% 해상도와 그림자 끄기를 지정한다. SINGLE_FRAME은 Playwright가 로컬 번들의 경기 장면 그리기 호출 한 곳만 가로채 캡처 요청 때마다 한 프레임을 그린다. 입력·카메라·HUD·WebSocket·서버 시간은 그대로 두고 조준 화면의 실제 중앙 픽셀과 서버 상태, 로비 복귀까지 동일한 검사를 수행한다. 프레임 처리량과 연속 플레이는 이 시험으로 판정하지 않는다. 배포 파일은 건드리지 않는다.
