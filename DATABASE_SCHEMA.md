# DATABASE_SCHEMA

## 검증 범위
supabase/schema.sql은 빈 개발 환경용 설계 초안이다. PGlite의 PostgreSQL과 테스트용 auth.users·auth.sessions·auth.uid()에서 실행했다. 실제 클라우드 마이그레이션 이력은 없다. 운영 DB에 그대로 적용하지 않는다. Supabase의 권한·인증 동작과 데이터 API 노출 범위는 별도 검토한다.

arena 전용 스키마를 사용한다. profiles와 wallets의 키는 동일 auth.users.id다. 닉네임 등록은 계정 데이터 기존 소유자를 바꾸지 않는다. RLS를 모든 테이블에 켜고 anon과 authenticated의 기본 권한을 회수한 뒤 본인 데이터, 관계 당사자, 공개 카탈로그만 조회하도록 제한했다. Data API에는 arena를 추가하지 않는 구성을 우선한다. API는 사용자 JWT를 확인하고 서버에서 매개변수화된 SQL을 실행한다. DB 접속 역할은 arena만 접근하는 별도 전용 역할로 준비해야 한다. SQL의 service_role은 격리 테스트 기준이며 키를 웹에 전달하지 않는다.

| 범위 | 테이블과 제약 |
|---|---|
| 계정 | profiles(user_id, xp, 파생 level, settings), wallets(음수 차단, version) |
| 거래 | currency_ledger(중복 키 유일), catalog_items, inventory(소유자와 아이템 유일), equipped_items(소유권 복합 FK), shop_rotations(서울 날짜·슬롯), reward_boxes(행 잠금) |
| 성장 | achievements, user_achievements, seasons, ratings, weapon_stats. 시즌과 등급은 아직 스키마 단계 |
| 경기 | matches, match_players, match_settlements. 경기 UUID와 사용자 ID 기준. 요청 본문에서 점수·보상량을 받지 않음 |
| 관계와 운영 | friendships, reports(같은 경기의 신고자와 대상), moderation_actions, bug_reports, announcements |

**정산**은 종료 콜백에서 서버의 경기 통계를 복사하고 비동기 트랜잭션으로 저장한다. 동일 match_id 재시도는 추가 지급을 하지 않는다. 첫 승리 토큰과 상자는 업적의 복합 PK로 중복을 막는다. 보상은 현재 기본 공개 빠른 경기 중 유효 계정 둘 이상, 60초 이상만 후보로 삼는다. 개인 연습은 저장하지 않는다. 실서비스 전 참여시간과 악용 방지 조건을 추가 검토한다. 예외 시 최대 4회 시도하며 재시작 뒤 복구하는 영구 큐는 미구현이다.

**경제**는 서울 날짜별 첫 조회로 상품을 결정한다. 서버가 활성 상품의 가격과 소유권을 확인한다. 구매 요청 UUID, 잔액 검사, 인벤토리, 원장을 하나의 함수 호출에서 갱신한다. 무료 상자는 활성 아이템별 동일 확률이다. 중복은 50코인으로 전환한다. 실제 결제는 없다.

**배포 전**에는 승인된 개발 프로젝트에서 CLI로 마이그레이션을 생성하고 권한·보안 권고를 검토한다. auth.sessions의 id, user_id, not_after에 대한 별도 접근 권한이 없으면 인증을 거부한다. 익명 → Google 연결은 동일 사용자 ID 유지와 중복 계정 충돌을 실제 프로젝트에서 검증해야 한다. 세션은 메모리만 사용한다. 창을 닫으면 게스트가 복구되지 않을 수 있다.
