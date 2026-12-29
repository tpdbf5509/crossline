# CROSSLINE · 로컬 멀티플레이 테스트 빌드

[개발 지침](AGENTS.md) · [디자인 지침](DESIGN_GUIDE.md) · [현재 개발 진행서](IMPLEMENTATION_CHECKLIST.md) · [개발 기록](DEVELOPMENT_LOG.md) · [통합 기획서](docs/COMIC_FPS_GAME_DESIGN.md)

## 0.1.10 · 전투 업데이트

기본 체력은 100이다. 저격총의 직접 헤드샷과 산탄총의 근거리 전탄 명중은 한 번에 상대를 처치한다. [세부 수치](CHANGELOG.md) · [검증 방법](TEST_PLAN.md)

[GitHub Pages에서 플레이](https://tpdbf5509.github.io/crossline/) · [배포 방법](docs/GITHUB_PAGES.md) · 전용 서버 연결 전에는 개인 연습만 지원한다.

**2026-12-29 확인** · 기존 Vercel 웹은 0.1.10 배포 후 현재 HTTP 402로 접속이 막혀 있다. [배포 기록](docs/DEPLOYMENT.md)을 참고한다. 로컬에서는 서버와 웹을 같은 버전으로 실행한다.

## 0.1.9 · 멀티플레이 웹 클라이언트

[웹 열기](https://crossline-multiplayer.vercel.app/) · [클라우드 연결 순서](docs/DEPLOYMENT.md)

0.1.9 배포 당시에는 전용 서버 연결을 기다리며 개인 사격장만 실행했다. 온라인 경기는 로컬 시험까지 진행했다. 기존 개인 연습 주소와 배포를 분리했다.

[전용 서버 안내](docs/DEDICATED.md) · [서버만 설치](deploy/README.md) · [WSS 경기 측정](PERFORMANCE_REPORT.md)

Node 24가 설치된 Linux에서 `npm ci`, `npm run build`, `npm run package:server`를 실행하면 `dist/crossline-dedicated-0.1.10.tar.gz`가 만들어진다. 서버 배포본에는 실행에 필요한 TypeScript, 운영 설정 예시, 잠금 파일과 무결성 목록이 들어 있다. 프론트는 별도로 빌드한다. 공개 멀티플레이 서비스는 아직 배포하지 않았다.

로컬 플레이는 `npm run dev` 후 http://127.0.0.1:3000 에서 방 만들기 → 비공개 → 팀 데스매치 → 2대2 또는 5대5를 선택한다. 프로토콜 v4에서 연결을 유지한 채 로그인 세션을 갱신한다. [인증과 부하 시험](TEST_PLAN.md)은 임시 서명 키와 격리된 PostgreSQL을 사용한다.

## 0.1.6 · 친구 커스텀 경기와 독립 서버

[실행 및 서버 분리 안내](docs/DEDICATED.md) · [2대2 대기실](docs/screens/custom-2v2-0.1.6.png) · [5대5 대기실](docs/screens/custom-5v5-0.1.6.png) · [서버 측정](PERFORMANCE_REPORT.md) · [검증 절차](TEST_PLAN.md)

Node 24에서 `npm ci`와 `npm run dev`를 실행하고 http://127.0.0.1:3000 을 연다. 방 만들기에서 비공개 팀 데스매치 2대2 또는 5대5를 선택한다. 네 창 또는 열 창을 직접 띄우기 어려우면 `npm run test:custom` 또는 `npm run load:custom`으로 가상 참가자를 연결한다. 기존 개인 사격장 주소는 멀티플레이와 연결되지 않았다. 운영 서버는 아직 배포하지 않았다.

## 0.1.5 · 로컬 개발판

브라우저의 일시 정지로 연결이 끊기던 경우와 실제 서버 무응답을 구분한다. 캠퍼스의 조명 계산에 필요하지 않은 표면 분할도 줄였다. [성능과 한계](PERFORMANCE_REPORT.md) · [재현 절차](TEST_PLAN.md) · [체육관](docs/screens/campus-0.1.5/court.png) · [교실](docs/screens/campus-0.1.5/class.png) · [창밖](docs/screens/campus-0.1.5/window.png)

이 버전은 로컬 빌드다. 아래 공개 개인 연습판은 0.1.4이며 소켓 감시는 전용 서버에 접속하는 클라이언트에서만 작동한다.

## 0.1.4 · 실내 스카이 캠퍼스

[변경 전후 비교](docs/screens/compare-0.1.4.jpg) · [체육관](docs/screens/campus-0.1.4/court.png) · [교실](docs/screens/campus-0.1.4/class.png) · [도서관](docs/screens/campus-0.1.4/library.png) · [급식실](docs/screens/campus-0.1.4/cafe.png) · [관람 통로](docs/screens/campus-0.1.4/bridge.png) · [노을](docs/screens/campus-0.1.4/sunset.png)

로비에서 맵 이름을 클릭하고 **스카이 캠퍼스 → 맑은 낮 → 선택 적용** 후 사격장에 들어간다. 시작점 정면은 실내 코트다. 입구 오른쪽 복도로 들어가면 창가 교실과 휴게실, 왼쪽에는 급식실과 도서관이 있다. 중앙 계단에서 올라가면 체육관을 내려다볼 수 있다. 노을·야간·비는 로비에서 선택한다. 다른 맵 선택을 저장한 적이 있으면 기존 선택이 유지된다.

클라이언트와 서버 모두 arena-5가 필요하다. 사격장 정적 빌드는 단독 연습용이다. 창이 있는 높은 곳도 외벽은 막혀 있으며, 계단실의 파괴 가능한 구간과 구분된다. 정적 에셋과 라이선스는 빌드에 들어 있다. 모델 재압축은 필요할 때만 Linux x64 프로젝트 루트에서 node scripts/campus-art.mjs로 실행한다. 변환 후 assets/manifest.json의 해시와 라이선스를 다시 확인한다.

게임 이름은 사용자가 결정한다. CROSSLINE은 저장소 식별자다. PC용 브라우저와 키보드·마우스를 사용한다. [Vercel 개인 사격장](https://crossline-practice.vercel.app/)에서 혼자 플레이할 수 있다. 인터넷 멀티플레이 서버는 아직 없다. 한 PC에서 브라우저 창 두 개로 실제 서버에 접속하거나 가상 클라이언트로 5대5를 재현할 수 있다.

## 조작

[개인 연습판](https://crossline-practice.vercel.app/)에서 로비의 맵 이름 → 도심 번화가 → 노을 → 선택 적용 → 사격장 입장 순으로 누르면 새 코스를 볼 수 있다. 맵 미리보기의 초록색 점은 탈것, 노란색 삼각형은 시작 지점이다. 주행 중 D·R·N은 전진·후진·정지를 나타낸다. 내릴 자리가 없으면 넓은 곳으로 이동한 뒤 F를 다시 누른다.

[맵 선택](docs/screens/arena-picker-0.1.3.png) · [도심 노을](docs/screens/arena-city-0.1.3.png) · [주행 HUD](docs/screens/motion-drive-0.1.3.png)

설정에서 X/Y 공통 감도(기본 0.5)와 조준 감도(기본 70%)를 숫자로 입력한다. 사격장 시작점 오른쪽의 의자에 다가가 F로 타고 내린다. WASD로 운전하며 마우스로 주위를 본다. 3번 장비는 우클릭으로 약 5배 확대된다. 3번과 4번의 발사 후 동작은 자동이다.

## 실행

Node.js 24와 npm을 설치한 환경에서 압축을 푼 프로젝트 루트로 이동한다. 개발에 사용한 버전은 Node 24.22.3, npm 11.19.1이다.

```sh
npm ci
npm run dev
```

빌드가 끝나면 **실행한 컴퓨터**에서 [http://localhost:3000](http://localhost:3000)을 연다. 클라우드 컴퓨터의 localhost는 사용자 PC와 다르다. 루프백 포트만 사용한다. 두 번째 실행부터 빌드가 이미 있으면 `npm start`로 충분하다. 코드 수정 후에는 다시 빌드한다. 종료는 Ctrl+C다. 포트를 바꿀 때 .env.example을 .env로 복사하고 SERVER_PORT와 ALLOWED_ORIGINS를 함께 바꾼다. 기본 로컬 게스트에는 키와 회원가입이 필요 없다. 진행 내용은 영구 계정에 저장되지 않는다.

## 플레이

- **혼자 연습**하려면 상단 사격장 → 플레이를 누른다. 표적 다섯 개가 리스폰한다. 숫자 1~0으로 10개 장비를 선택한다. 시작 지점 오른쪽 앞에 사무용 의자가 있다. 다가가 F로 탑승하고 WASD로 운전한 뒤 F로 내린다.
- **조준 화면**은 사격장에서 1번을 선택한 뒤 우클릭을 누르고 있으면 확인할 수 있다. 3번은 더 크게 확대되며 중앙에 가는 눈금이 나타난다. 우클릭을 놓으면 원래 화면으로 돌아온다.
- **5대5**는 플레이 → 팀 데스매치 → 스카이 캠퍼스에서 방 만들기 → 비공개를 선택한다. ESC 메뉴의 7자리 코드를 다른 창의 방 참가에서 사용한다. 방장 외 참가자가 준비를 누르면 방장이 시작할 수 있다. 10명이면 5대5이며 2명부터 축소 인원 테스트가 가능하다. 공개 방은 2명부터 자동 시작한다. 배틀로얄에는 15초 모집 시간이 있다. 도중 참여가 제한된다.
- **파티**는 하단 파티 메뉴에서 만든다. 최대 5명으로 파티 코드를 사용한다. 파티장이 빠른 매칭 또는 새 방 생성을 누르면 같은 방에 입장하고 파티는 해제된다. 팀은 자동 균형 배정이다. 관전은 방 참가에서 선택한다. 비공개 방장은 관전자에게 감독 권한을 줄 수 있다.
- **장비와 모드**는 무기고와 로비의 모드 이름, 맵 이름을 누르면 변경된다. 로비 캐릭터와 무기는 드래그로 돌려 볼 수 있다. 실제로 접속된 방의 환경 설정이 우선한다.
- **조작**은 WASD 이동, Shift 질주, Ctrl 앉기·질주 중 슬라이드, C 엎드리기, Alt 조용히 걷기, Space 점프, Q/E 기울이기, 마우스 좌우 버튼 발사·정밀 조준, R 장전, V 근접·문 발차기, X 죽은 척, B 도발, H 붙잡기, G 던지기, F 상호작용이다. 소화기를 들고 좌클릭하면 분사한다. 사망 중 숫자로 다음 장비를 선택한다. Enter 채팅, 채팅 중 Tab 범위 전환, 평소 Tab 점수판, ESC 메뉴. 브라우저가 마우스 잠금을 허용해야 한다.
- **목표**는 팀/개인 처치, 난투 이벤트, 배틀로얄 최종 생존, 점령전 A·B·C 유지, 가상 장치 모드 X 구역에서 블루 설치·레드 해체(F 2초)다. 장치 모드는 7라운드 선승이다. 각 모드의 검증 범위는 TEST_PLAN.md를 확인한다.
- **인터넷 친구 접속**은 별도의 HTTPS/WSS 호스팅과 권한 검증이 필요하다. 방 코드만으로 다른 컴퓨터에서 로컬 서버에 연결되지는 않는다. 개발 포트를 인터넷에 직접 공개하지 않는다.

## 검증과 인계

`npm test`는 로컬 TCP 소켓과 격리된 PostgreSQL WASM을 쓴다. `npm run e2e`는 빌드 후 실행한다. Chromium 경로가 /usr/bin/chromium이 아니면 CHROMIUM 환경변수에 실행 파일 경로를 지정한다. `npm run load -- 20 120 --warm`은 npm start와 동일한 초기화를 적용하는 가상 20명·120초 부하 시험이다. 세부 명령과 한계는 TEST_PLAN.md, PERFORMANCE_REPORT.md에 기록했다.

- [원문](docs/COMIC_FPS_GAME_DESIGN.md) · [요구사항](REQUIREMENTS_TRACEABILITY.md) · [단계](IMPLEMENTATION_CHECKLIST.md)
- [기술 설계](TECHNICAL_DESIGN.md) · [네트워크](NETWORK_ARCHITECTURE.md) · [DB](DATABASE_SCHEMA.md) · [배포](docs/DEPLOYMENT.md)
- [알려진 문제](KNOWN_ISSUES.md) · [개발 기록](DEVELOPMENT_LOG.md) · [라이선스](ASSET_LICENSES.md) · [보안](SECURITY_POLICY.md)

## 테스트 빌드 화면

[로비](docs/screens/lobby.png) · [사격장](docs/screens/practice.png) · [일반 조준](docs/screens/aim-standard-0.1.2.png) · [저격 조준](docs/screens/aim-precision-0.1.2.png)
