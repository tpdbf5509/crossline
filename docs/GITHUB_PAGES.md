# CROSSLINE · GitHub Pages

배포 대상은 https://tpdbf5509.github.io/crossline/ 이다. GitHub Pages는 정적 웹만 제공한다. 기존 Vercel 프로젝트와 전용 게임 서버 설정은 유지한다.

## 검증과 업데이트

1. Node.js 24에서 `npm ci`, `npm run build`, `npm run build:pages`, `npm run scan`을 실행한다. 저장소 이름이 바뀌면 빌드와 테스트의 `/crossline/` 경로도 함께 변경한다.
2. Chromium 환경에서 `BROWSER_WAIT_MS=90000 node --import tsx tests/e2e/practice.ts --pages`로 하위 경로, 로비, 조준, 무기 전환, 탄약, 복귀를 확인한다.
3. 공개 승인 후 별도 작업 디렉터리에서 최신 `gh-pages` 브랜치에 `apps/web/dist-pages/` 내용만 동기화한다. 숨김 파일 `.nojekyll`을 포함하고 소스와 환경 파일은 제외한다. 변경 목록을 확인한 뒤 일반 커밋·푸시한다. Pages 게시 원본은 해당 브랜치의 루트다.
4. 게시 후 HTTPS에서 빌드 번호, `deployment.json`, JS, CSS, WASM 및 모델 로딩을 확인한다. 이전 버전 복구는 배포 커밋을 되돌리는 새 커밋으로 한다.

## 연결 범위

게임 및 인증 주소가 비어 있으면 개인 연습만 열린다. 실서비스를 연결할 때 허용 출처는 경로가 없는 `https://tpdbf5509.github.io`이다. 같은 계정의 다른 Pages 프로젝트와 브라우저 저장소 및 출처를 공유하므로 실제 로그인 도입 전 전용 도메인 격리를 검토한다. Pages에서는 HTML의 CSP 메타 정책을 사용하며 응답 헤더 전용 정책인 frame-ancestors는 적용되지 않는다.
