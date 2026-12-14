# CROSSLINE 0.1.6 전용 서버 실행 안내

## 한 PC에서 개발

Node.js 24 환경에서 프로젝트 최상위 디렉터리로 이동한다. 처음에는 `npm ci` 후 `npm run dev`를 실행한다. 로컬 테스트용으로 전용 게임 프로세스가 정적 파일도 제공한다. 브라우저에서 http://127.0.0.1:3000 을 열고 다른 창에서도 같은 주소를 연다. 이 주소는 다른 PC에 공유할 수 없다.

1. 방 만들기 → 비공개 → 팀 데스매치에서 2 대 2 또는 5 대 5를 고른다. 맵, 날씨, 시간과 점수를 고른다.
2. 초대 링크 복사를 눌러 다른 창에서 연다. 참가자는 닉네임을 확인하고 참가한다. 방 참가 메뉴에 7자리 코드를 넣어도 된다. 링크의 #room 값은 초대를 받은 사람만 보관한다.
3. 빈자리가 있는 팀으로 옮길 수 있다. 방장은 서로 다른 팀의 선수를 한 명씩 선택해 교환한다. 바뀐 선수는 다시 준비한다. 관전자는 별도 자리이며 방장이 감독으로 지정할 수 있다.
4. 4명 또는 10명이 연결되고 방장 외 전원이 준비하면 방장이나 감독이 시작할 수 있다. 5초 안에 각 창에서 경기 입장을 눌러 마우스를 잠근다. 준비가 풀리거나 선수가 끊기면 시작을 취소한다.
5. 경기 중 ESC 메뉴에서 방장과 감독은 일시 정지하거나 재개할 수 있다. 방장이 나가면 남은 온라인 선수에게 권한을 넘긴다. 플레이어가 한 명도 남지 않으면 방을 정리한다.
6. 일시적인 단절은 원래 탭에서만 자동 복구한다. 60초 동안 자리를 예약한다. 나가기 버튼은 즉시 자리를 반납한다. 고정 인원 경기 시작 후에는 관전과 재접속만 허용한다. 새로고침이나 서버 프로세스 교체는 진행 중인 세션을 복구하지 못한다.

## 프론트와 서버 분리 시험

같은 PC의 Linux 셸 두 개에서 각각 프로젝트 루트를 연다. 테스트용 로컬 게스트만 쓴다. 서버 프로세스를 방장 브라우저와 독립적으로 유지한다.

```sh
ALLOWED_ORIGINS=http://127.0.0.1:5173 SERVER_PORT=3000 npm run start:dedicated
```

```sh
VITE_GAME_SERVER_URL=http://127.0.0.1:3000 npm run build
npm exec -- vite preview apps/web --host 127.0.0.1 --port 5173 --strictPort
```

브라우저는 http://127.0.0.1:5173 으로 접속한다. 주소가 바뀌면 Vite 빌드만 갱신한다. 로컬 자동 시험은 `npm run test:custom`과 `npm run test:custom -- --five`로 실행한다. Chromium 경로는 CHROMIUM으로 설정한다. 브라우저 두 개와 가상 참가자가 실제 WebSocket을 쓴다. 테스트 프로세스가 웹 3013과 게임 3014를 사용한 뒤 닫는다.

## 독립 Linux VM 운영 구성안

현재 단계는 로컬 검증이다. 공개 도메인, 실계정, 과금 리소스, 방화벽 변경, 운영 서비스 설치·재시작은 이번 작업에 포함하지 않았다.

- Vercel에는 멀티플레이 정적 빌드인 `apps/web/dist`만 올린다. [정적 배포 설정 예시](../deploy/vercel.static.json)의 호스트를 실제 게임 서버, Supabase 프로젝트 도메인으로 바꾼 뒤 별도 멀티플레이 프로젝트에 사용한다. 기존 사격장 프로젝트는 그대로 유지한다. 공개 빌드 변수 VITE_GAME_SERVER_URL은 https://game.example.com 같은 정확한 출처로 설정한다. 경로나 말단 슬래시는 제외한다. 로그인 리디렉션 허용 목록에는 웹 출처를 등록한다.
- 게임 서버는 Oracle VM 등 Linux x86_64 또는 ARM64 한 대에서 Node 24 프로세스 한 개로 여러 방을 구동한다. 동일 프로세스가 HTTP API와 WebSocket을 받는다. 여러 프로세스로 무작위 분산하면 재접속이 다른 방으로 가므로 사용하지 않는다. 프로세스 재시작 시 메모리 경기는 사라진다.
- 서버 쪽에는 앱과 공통 패키지, 각 workspace의 package.json, 루트 package.json과 lockfile을 설치한다. 대상 아키텍처에서 `npm ci --omit=dev`를 실행한다. Rapier는 WASM이며 런타임은 Node 자체 TypeScript 변환을 이용한다. 개발 PC의 node_modules를 옮기지 않는다. 실제 ARM64 검증은 별도다.
- [서버 변수 예시](../deploy/.env.server.example)로 /etc/crossline/server.env 를 구성한다. 운영은 TLS_PROXY=1, AUTH_ENABLED=1, HTTPS 허용 출처와 Supabase 설정이 필요하다. 서버 비밀은 운영 호스트의 접근이 제한된 설정에서만 관리한다. systemd가 읽을 수 있게 root 소유, 0600으로 유지한다. DB 최소 권한과 RLS, 승인된 스키마 적용 여부를 확인한다.
- [systemd 서비스](../deploy/crossline.service)는 로그인 불가 crossline 계정과 /opt/crossline 경로를 가정한다. 서비스 사용자는 코드에 읽기 권한만 갖는다. systemd의 PATH에서 Node 24가 선택되는지 확인한다. 실패하면 4초 뒤 재시작하고 120초 내 시작 시도는 6회로 제한한다. 정상 종료는 SIGTERM으로 한다.
- [Caddy 설정](../deploy/Caddyfile)에서 도메인을 교체한다. 동일 호스트에서 TLS를 종료하고 HTTP 및 WebSocket 업그레이드를 127.0.0.1:3000에 전달한다. 프록시가 전달 프로토콜을 덮어쓰고 브라우저의 Origin은 유지한다. 외부에는 승인한 HTTPS 경로만 제공한다. 포트 3000, DB 및 관리 포트는 공개하지 않는다. 인증서 발급·갱신 방법과 네트워크 정책은 배포 전 확인한다.
- `/health`는 프로세스 상태와 프로토콜 버전만 제공한다. Supabase 연결과 로그인은 따로 확인한다. 승인된 VM에서 `systemctl status crossline`과 `journalctl -u crossline -f`로 확인한다. game_status는 접속 소켓, 경기방, 활동 중인 방, 예약 좌석, 누적 틱과 지연으로 건너뛴 일정 횟수, 구간 CPU 사용률과 RSS·힙 MiB를 기록한다. CPU 100%는 논리 코어 하나에 해당한다. 방이 계속 존재할 때 intervalTicks / intervalSeconds로 구간 틱레이트를 계산한다.
- 실제 배포 전 [운영 검증 목록](DEPLOYMENT.md)과 [보안 정책](../SECURITY_POLICY.md)을 점검한다. 요금 및 가용 자원, 인증서, ARM64 성능, 네트워크 지연, Supabase, 비정상 종료 후 systemd 재기동은 대상 환경에서 확인해야 한다.
