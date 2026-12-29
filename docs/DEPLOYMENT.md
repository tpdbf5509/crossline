# 개발 배포 준비 기록

현재 정적 호스팅은 [GitHub Pages](GITHUB_PAGES.md)다. 아래 Vercel 내용은 이전 배포 기록이다.

## 0.1.10 · Vercel 상태

- 배포 당시 [0ffb450](https://github.com/tpdbf5509/crossline/commit/0ffb450)의 정적 파일 158개가 Vercel과 일치했다. 운영 주소에서 HTML과 설정, 변경된 JS 3개가 HTTP 200이었다. 게임 서버와 인증 주소는 미설정이었다.
- 2026-12-29 UTC 재확인 시 [운영 주소](https://crossline-multiplayer.vercel.app/)와 `/deployment.json` 모두 HTTP 402였다. 루트 오류 코드는 `DEPLOYMENT_DISABLED`였다. 비활성화 사유와 비용 발생 여부는 미확인이다.
- 다음에는 프로젝트 관리 화면의 비활성화 사유와 무료 한도를 확인한다. 복구 후 두 경로의 HTTP 200, 빌드 번호, 개인 연습 진입을 다시 검증한다. 공인 WSS와 실계정 연결은 별도 검증한다.

## 0.1.9 · 2026-12-14 · 클라이언트 배포와 남은 연결

[멀티플레이 웹](https://crossline-multiplayer.vercel.app/)은 기존 [사격장](https://crossline-practice.vercel.app/)과 별도 Vercel 프로젝트다. HTTPS 주소가 있어도 전용 게임 서버는 별도로 필요하다. 현재 deployment.json은 두 주소 모두 null이고 개인 연습만 열린다. 배포 READY와 158개 파일의 SHA-1 일치, Vercel 커넥터를 통한 [11개 경로 HTTP 200](measurements/vercel-0.1.9.json)을 확인했다. 비로그인 외부 회선은 추가 검증한다.

### 사용량과 계정 조건

- Oracle Cloud 계정이 아직 없다. [Oracle 무료 가입](https://www.oracle.com/kr/cloud/free/)과 본인 확인은 계정 소유자가 담당한다. 무료 자원, 지역 재고, 부팅 볼륨, 전송량, 공인 IP, 유휴 자원 회수 조건을 콘솔에서 확인한다. 임시 체험 크레딧에 의존하거나 과금 전환을 선택하지 않는다. 공식 FAQ 요청은 HTTP 403으로 거부됐고 현재 환경의 네트워크 허용 범위를 확대할 수 없었다. 숫자나 비용을 확정하지 않았다.
- 연결된 Supabase Free 조직에 활성 프로젝트 2개가 있다. 두 프로젝트 모두 이 게임 전용이 아니다. [공식 무료 정책](https://supabase.com/docs/guides/platform/billing-on-supabase)에 따르면 소유자·관리자인 조직 전체에서 무료 프로젝트 2개까지 허용되며 중지된 프로젝트는 제외된다. 조직만 추가해도 한도가 늘지 않는다. 기존 프로젝트를 수정 또는 중지하지 않았다. 전용 프로젝트가 확보될 때까지 영구 데이터 연동을 보류한다.
- 사격장 배포 당시 Hobby 계정 기록이 있다. 이번에 정적 파일 12,971,525바이트만 올렸다. 함수·유료 기능을 설정하지 않았다. 현재 Vercel 팀의 요금제와 잔여 월간 할당량은 연결 도구에서 확인되지 않았다. 장기 운영비 0원은 미검증이다.

### 실서비스 연결 순서

1. 무료 Linux VM과 관리 가능한 게임용 DNS 이름, 독립 Supabase 개발 프로젝트를 확보한다. 관리 접속은 제한한 경로만 허용한다. 프로젝트의 비대칭 JWT, 인증 공급자와 허용 리디렉션에 웹 주소를 설정한다. [DB 설계](../DATABASE_SCHEMA.md)와 [스키마](../supabase/schema.sql)를 검토한다. 기존 서비스에 적용하지 않는다.
2. 새 VM에서 [패키지 설치](../deploy/README.md)를 따른다. 전용 압축본 SHA-256은 `04a0809f2a0b9d70822ea80d9417fc423fee8fad653bda7c7413c102f73adffd`이다. 게임 서버의 공개 주소, 웹 출처 및 Supabase 주소가 정해지면 웹 빌드 프로세스에 WEB_ORIGIN, VITE_GAME_SERVER_URL, SUPABASE_URL을 설정한다. WEB_ORIGIN은 https://crossline-multiplayer.vercel.app 이다. 셋 모두 HTTPS 출처이며 경로·슬래시·공백이 없어야 한다. 동작하는 주소를 확인하기 전에는 연결 설정을 공개하지 않는다.
3. 저장소에서 `npm run build`, `npm run build:cloud`, `npm run scan`을 순서대로 실행한다. 세 변수를 모두 생략하면 서버 대기 빌드다. 일부만 넣으면 실패한다. 연결 빌드는 dist/host 아래 Caddyfile과 server.env.example도 생성한다. 서버 전용 설정의 빈 값은 VM의 제한된 환경 파일에서만 채운다. 서버 포트는 루프백에 둔다. 비밀값과 DB 주소는 프론트엔드나 채팅에 넣지 않는다.
4. 서버 패키지에서 운영 환경변수를 주입한 상태로 `npm start -- --check`를 실행한다. 검사 통과 후 Caddy의 공인 인증서와 systemd 구동을 확인한다. 허용된 웹 출처에서 /health의 버전 4, /api/config의 인증 호스트 일치와 /ws의 공인 WSS 연결을 확인한다. 승인된 HTTPS 경로만 공개한다. HTTP 포트와 DB는 외부에 열지 않는다.
5. apps/web/dist-cloud 내용만 기존 멀티플레이 프로젝트 루트로 배포한다. deployment.json과 index.html 및 vercel.json의 CSP를 함께 갱신해야 한다. 배포 검증에 실패하면 기존 대기 빌드로 복구한다. 같은 Supabase 프로젝트에서 게스트·이메일 로그인과 실제 저장을 확인한다.
6. 서로 다른 회선에서 4명, 이어 10명이 비공개 방 초대 → 준비 → 팀 교환 → 시작 → 방장 이탈·복귀 → 경기 종료를 확인한다. 참가자별 점수, 중복 저장과 비공개 보상 미지급을 점검한다. 계정 식별자와 초대 코드를 남기지 않는다. 실사용자 결과는 가상 시험과 분리해 기록한다.

## 0.1.8 · 계정 경로를 포함한 로컬 시험

Vercel에서 기존 CROSSLINE 프로젝트를 확인했다. 팀에 등록된 별도 도메인이나 이름에 CROSSLINE이 들어간 연결 Supabase 프로젝트는 찾지 못했다. 다른 DNS 제공자나 다른 명칭의 프로젝트 존재 여부는 확인할 수 없다. Oracle 공식 무료 리소스 안내와 한국어 무료 소개 페이지 모두 이 환경에서 HTTP 403을 반환했다. 한국 리전 용량과 무료 제공 범위는 미확인이다. 운영 설정을 바꾸거나 리소스를 생성하지 않았다.

프로토콜 v4의 전용 패키지 SHA-256은 `6533126332d070f84eb4f809c9cd5a38b528ab5ddd07f732b84022225cfad650`이다. Linux x86_64에서 별도 압축 해제, 내부 파일 검증, 오프라인 의존성 17개 설치, 2대2 WSS와 정상 종료를 확인했다. [시험 기록](measurements/auth-tls-0.1.8.txt)과 [실행 순서](../TEST_PLAN.md)를 참고한다.

## 0.1.7 · 로컬 TLS 프록시와 독립 패키지

[실행 안내](DEDICATED.md)와 [검증 절차](../TEST_PLAN.md)에 따라 테스트 전용 Caddy와 임시 로컬 CA를 사용했다. 실제 인증서 발급과 외부 서비스 공개는 수행하지 않았다. 로컬에서는 배포 예시의 게임 호스트를 루프백으로 바꾸고 내부 TLS를 사용한다. 실서비스에서는 기존 Caddyfile의 게임 도메인, Vercel 설정의 게임·Supabase 출처, 서버 HTTPS 허용 출처를 각각 검토한다.

## 0.1.6 · 정적 웹과 상시 게임 프로세스

[전용 서버 실행과 운영 안내](DEDICATED.md)를 참고한다. 로컬 교차 출처 시험을 수행했다. 기존 개인 사격장과 외부 서비스 설정은 그대로 유지한다.

## 2026-12-13 UTC · 0.1.4 실내 스카이 캠퍼스
사용자가 기존 개인 연습 주소에 무료 정적 빌드 갱신을 승인했다. 기존 프로젝트의 [개인 사격장](https://crossline-practice.vercel.app/)에 dist-practice 파일만 반영했다. 523개 파일 사전 비밀 패턴 검사에서 탐지 0건이었다. 132개 기존 파일은 동일한 SHA-1을 재사용했고 새 파일과 변경 파일 22개를 전송했다. 준비 상태 READY와 기본 도메인이 새 배포를 가리키는 것을 확인했다. 154개 모든 배포 경로와 파일 SHA-1이 로컬 정적 빌드와 일치했다.

Vercel 커넥터로 HTML의 BUILD 0.1.4와 새 메인 스크립트 참조를 확인했다. 루트 HTML, 메인 JS, 연습 JS, Basis WASM, 소파 GLB, 마루 KTX2, licenses.txt의 HTTP 상태가 모두 200이다. 실제 WebGL 플레이는 로컬 Chromium에서 시험했다. 사용자 PC·다른 지역의 공용 네트워크에서 플레이하지 않았다. 전용 멀티플레이 서버, 요금제, 결제 설정, 저장소 및 Supabase 설정은 변경하지 않았다. 현재 잔여 무료 한도나 향후 운영비를 보장할 수 없다.

## 2026-12-13 · 0.1.3 개인 사격장 갱신
[같은 개인 연습 주소](https://crossline-practice.vercel.app/)에 정적 연습 빌드만 갱신했다. 사전 비밀 검사 398개 파일에서 탐지 0건. HTML, CSS, JS 두 개를 교체하고 나머지 132개는 기존 해시로 참조했다. Vercel READY, 기존 주소 연결 및 배포 파일 136개의 경로와 SHA-1 일치를 확인했다. Vercel 커넥터에서 HTML의 0.1.3과 새 메인 모듈을 확인했다. 변경된 네 파일 모두 HTTP 200이다. 브라우저 동작 시험은 같은 로컬 정적 빌드로 했다. 개인 연습판에는 전용 서버, 계정, DB, 과금 구성 변경이 없다.

## 2026-12-13 · 0.1.2 개인 사격장 갱신
같은 Vercel 프로젝트의 정적 연습판만 교체했다. 새 HTML 및 JS 2개와 동일한 기존 파일 133개를 사용했다. 배포 상태 READY, 대상 주소의 HTML에서 BUILD 0.1.2 및 새 메인 모듈을 확인했고 배포 파일 136개의 경로와 해시가 빌드와 일치했다. Vercel 커넥터를 통한 조회이며 별도 비로그인 회선 검증은 남아 있다. 전용 서버·DB·외부 계정·요금제 변경은 없다.

## 2026-12-13 · Vercel 사격장
[개인 연습](https://crossline-practice.vercel.app/)은 Hobby 계정에서 새 프로젝트 crossline-practice의 정적 파일만 공개했다. Vercel READY, HTML·메인 JS·사격장 JS HTTP 200, 136개 배포 파일과 로컬 SHA-1 일치. 별도 비로그인 요청은 작업 환경 프록시의 CONNECT 403으로 외부 회선 확인이 남았다. 월간 잔여량과 장기 무료 운영은 미검증이다.

재현은 npm ci 후 npm run build, npm run build:practice, npm run scan, node --import tsx tests/e2e/practice.ts 순이다. Vercel에는 apps/web/dist-practice 내용만 정적 루트에 올린다. 서버 키나 환경 파일을 전송하지 않는다. 로컬 전용 서버와 함께 사용하는 npm run dev는 원래 dist를 사용한다. 연습 모드는 사용자 기기에서 별도 Room을 돌리고 인증, 정산, 경기 전적, 네트워크 접속을 사용하지 않는다.

## 전용 서버 운영 준비
전용 서버 배포, 과금 전환과 방화벽 변경은 하지 않았다. 0.1.6의 운영 구성에는 인증·TLS·HTTPS 출처가 모두 필요하다. 승인과 보안 시험 없이 공개하지 않는다.

1. 한국 리전의 [Oracle Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) 가용 여부, 회수 및 전송 비용, ARM/x64 호환성과 보안 업데이트를 실제 계정과 공식 정책으로 확인한다. 작업 환경에서 문서 접근은 HTTP 403이었다. 무료 VM 확보와 서버 실측은 미확인이다.
2. [Vercel Hobby](https://vercel.com/docs/plans/hobby) 약관, 비상업 요건, 대역폭을 검증한다. 직접 문서 접근은 403이고 문서 커넥터는 해당 약관을 반환하지 않았다. 현재 웹은 같은 출처의 /ws 및 /api를 전제로 하므로 정적 dist만 올리면 게임이 연결되지 않는다. 초기에는 동일 호스트에 정적 파일과 WSS 프록시를 같이 배치하는 안이 적합하다.
3. [Supabase 요금제](https://supabase.com/docs/guides/platform/billing-on-supabase), [MAU](https://supabase.com/docs/guides/platform/manage-your-usage/monthly-active-users), [스토리지 전송량](https://supabase.com/docs/guides/storage/serving/bandwidth) 공식 검색 결과의 무료 기준은 프로젝트 2개, 50,000 MAU, 스토리지 전송량 캐시 5GB와 비캐시 5GB다. 기존 사용량·인증 발송·DB 용량·휴면·백업·리전은 미검증이다. 게임 트래픽은 Supabase를 통하지 않는다. 월 0원 판정에는 계약, 남은 한도 및 실제 청구 내역 확인이 필요하다.
4. 격리된 개발 프로젝트에서 비대칭 서명, 익명·이메일·Google 제공자와 리디렉션 URL을 승인된 HTTPS 출처에 제한한다. DATABASE_SCHEMA.md를 검토한 뒤 서버 전용 Secret 저장소에 AUTH_ENABLED=1, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, DATABASE_URL, ALLOWED_ORIGINS를 설정한다. 로그인 없이 실제 비밀값을 입력할 필요는 없다. 지금 코드는 비대칭 JWKS와 직접 PostgreSQL TLS 인증을 사용한다. 서비스 역할 키나 JWT 공유 서명키가 필요하지 않다. DB 연결 문자열은 쿼리 옵션 없이 사용하고 유효한 서버 인증서를 요구한다. TLS 검증을 끄지 않는다.
5. 배포 후보에서 Node 프로세스는 루프백에 두고 443의 HTTPS/WSS 종단만 연결한다. 프록시는 Origin과 Upgrade 헤더를 유지하고 인증 정보·본문 로깅을 금지한다. 운영자는 승인된 관리 경로와 최소 권한으로만 접근한다. DB 포트와 SSH 전체 공개 금지. 외부 요청 수 제한과 운영 TLS 점검이 필요하다. 실제 서비스 재시작은 신규 참가 중단, 기존 경기 종료, 정산 큐 확인, SIGTERM, 새 버전 health 확인, 오류 시 직전 빌드 복구 순이다. 현재 SIGTERM은 활성 경기를 즉시 끝내므로 자동 배포 금지.
6. 오픈 전 중복 정산·보상, 복구 큐, 관리자 감사·신고, 2방 30분 및 24시간 누수, 실사용자, 실제 네트워크 지연, HTTPS, 시크릿 스캔을 다시 검증한다. 비용·목표 변경과 운영 공개는 승인을 받는다. 무료 성능 미달 시 병목 제거와 다른 무료 공급자 실측을 먼저 진행한다.
