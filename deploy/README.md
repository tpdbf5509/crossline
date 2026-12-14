# CROSSLINE 전용 서버 패키지

0.1.8 서버와 웹은 모두 프로토콜 v4를 사용한다. 인증 모드에서는 같은 사용자와 로그인 세션에서만 연결을 갱신한다. 운영 전용 DB 역할은 arena.session_active를 실행하고 auth.sessions의 id, user_id, not_after를 조회할 수 있어야 한다. 실제 권한은 별도 검토한다. 운영 상태에서 game_status의 expiredSessions, rejectedSessions와 storageFailures가 증가하는지 확인한다.

Linux와 Node.js 24용이다. 브라우저 클라이언트와 실제 환경변수는 포함하지 않는다. 빈 디렉터리에 압축을 풀고 아래 명령을 순서대로 실행한다.

```sh
sha256sum -c SHA256SUMS
npm ci --omit=dev --ignore-scripts --no-audit --no-fund
npm start
```

기본값은 로컬 테스트 전용이다. 같은 컴퓨터에서 http://127.0.0.1:3000/health 로 확인한다. 웹 파일을 제공하지 않으므로 루트에서 404가 정상이다. 웹 앱을 따로 띄울 때는 해당 주소를 ALLOWED_ORIGINS에 지정하고 프론트의 VITE_GAME_SERVER_URL을 게임 서버 출처로 빌드한다.

승인된 운영 환경에서는 전용 계정 crossline과 /opt/crossline 경로, systemd 서비스가 찾을 수 있는 Node 24가 필요하다. deploy/.env.server.example을 참고해 서버 관리자가 /etc/crossline/server.env 에 인증 정보를 준비한다. 파일 권한은 root 전용으로 제한한다. systemd의 EnvironmentFile은 실행 시 읽힌다. 게임 호스트와 웹 호스트를 실제 도메인으로 교체하고 같은 VM의 Caddy로 TLS를 종료한다. Node와 DB 포트는 공개하지 않는다. 설정 검증 후 별도 승인을 받은 환경에서만 서비스를 등록한다.

자동 재시작은 프로세스를 복구한다. 진행 중인 방과 재접속 토큰은 메모리에만 있어 서버 재시작 후에는 새 경기가 필요하다. 운영 전 실제 도메인과 Supabase 인증, 방화벽, 대상 아키텍처, 비용 한도를 별도 검증한다.
