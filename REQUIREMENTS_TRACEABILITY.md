# 요구사항 추적표
기준은 docs/COMIC_FPS_GAME_DESIGN.md 절 번호 및 총괄 지시서다. WPN은 초기 10종의 제안 목록을 채택한 세부 작업이다. 수치와 세부 배치는 원문의 제안이며 별도 확정으로 간주하지 않는다. QA는 별도 합격 관문이다. 검증 완료는 명시된 테스트 범위에만 해당한다.

| ID | 절 | 요구사항 | 구현 파일 | 테스트 | 상태 |
|---|---|---|---|---|---|
| PRD-001 | 1–2 | PC 브라우저 3D FPS | apps/web/src/play.ts | tests/e2e/run.ts | 검증 완료 |
| PRD-002 | 1–2 | 복수 외형과 둥근 코믹 캐릭터 | apps/web/src/render.ts | tests/e2e/run.ts | 구현 중 |
| PRD-003 | 1–2 | 독자적 디자인·스토리 캠페인 제외 | apps/web/src/render.ts | tests/e2e/run.ts | 구현 중 |
| PRD-004 | 1–2 | 플레이 흐름과 기능 플래그 | apps/web/src/render.ts | tests/e2e/run.ts | 구현 중 |
| PRD-005 | 1–2 | 웹 안정화 후 PC 독립판 | 미정 | TEST_PLAN.md | 미구현 |
| PRD-006 | 1–2 | 대한민국 우선 | docs/DEPLOYMENT.md | TEST_PLAN.md | 외부 설정 필요 |
| PRD-007 | 1–2 | 월 0원 실측 | docs/DEPLOYMENT.md | TEST_PLAN.md | 외부 설정 필요 |
| MOD-001 | 3 | 5대5 팀 데스매치 | apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 검증 완료 |
| MOD-002 | 3 | 개인 데스매치 | apps/game-server/src/room.ts · apps/game-server/src/objectives.ts | tests/unit/sim.test.ts | 구현 중 |
| MOD-003 | 3 | 코믹 난투전 | apps/game-server/src/room.ts · apps/game-server/src/objectives.ts | tests/unit/sim.test.ts | 구현 중 |
| MOD-004 | 3 | 배틀로얄 | apps/game-server/src/room.ts · apps/game-server/src/objectives.ts | tests/unit/sim.test.ts | 구현 중 |
| MOD-005 | 3 | 폭탄 설치 및 해체 | apps/game-server/src/room.ts · apps/game-server/src/objectives.ts | tests/unit/sim.test.ts | 구현 중 |
| MOD-006 | 3 | 점령전 | apps/game-server/src/room.ts · apps/game-server/src/objectives.ts | tests/unit/sim.test.ts | 구현 중 |
| MOD-007 | 3 | 난투 무작위 지급 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 구현 완료 |
| MOD-008 | 3 | 배틀로얄 맵 아이템 | apps/game-server/src/objectives.ts | tests/unit/sim.test.ts | 검증 완료 |
| MOD-009 | 3 | 기본 무기 레벨 제한 없음 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 구현 완료 |
| MOD-010 | 3 | 경쟁전 코믹 요소 공정성 제한 | 미정 | TEST_PLAN.md | 미구현 |
| ROOM-001 | 3 | 공개 방 생성 | apps/game-server/src/server.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 검증 완료 |
| ROOM-002 | 3 | 비공개 방 생성 | apps/game-server/src/server.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 검증 완료 |
| ROOM-003 | 3 | 코드 참가 | apps/game-server/src/server.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 검증 완료 |
| ROOM-004 | 3 | 자동 매칭 | apps/game-server/src/server.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 검증 완료 |
| ROOM-005 | 3 | 방장 설정·권한 | apps/game-server/src/room.ts · apps/web/src/play.ts | tests/integration/rooms.test.ts · tests/e2e/custom.ts | 검증 완료 |
| ROOM-006 | 3 | 커스텀 규칙 | apps/game-server/src/room.ts · apps/web/src/play.ts | tests/integration/rooms.test.ts · tests/e2e/custom.ts | 검증 완료 |
| ROOM-007 | 3 | 관전 별도 슬롯 | apps/game-server/src/server.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 검증 완료 |
| ROOM-008 | 3 | 감독 자유 카메라 | apps/web/src/play.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 구현 완료 |
| ROOM-009 | 3 | 감독 플레이어 시점 전환 | apps/web/src/play.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 구현 완료 |
| ROOM-010 | 3 | 감독 진행 제어 | apps/web/src/play.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 구현 완료 |
| ROOM-011 | 3 | 관전 조작 차단 | apps/game-server/src/server.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 검증 완료 |
| ROOM-012 | 3 | 방별 전투원 10명 제한 | apps/web/src/play.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts · tests/e2e/custom.ts | 검증 완료 |
| ROOM-013 | 3 | 코드 복사 | apps/web/src/play.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 구현 완료 |
| ROOM-014 | 3 | 팀 배정 | apps/game-server/src/server.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 검증 완료 |
| ROOM-015 | 3 | 준비 상태 | apps/game-server/src/server.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 검증 완료 |
| ROOM-016 | 3 | 맵 선택 | apps/web/src/arenaMenu.ts · apps/web/src/main.ts · apps/game-server/src/server.ts | tests/e2e/practice.ts · tests/integration/rooms.test.ts | 검증 완료 |
| ROOM-017 | 3 | 날씨 선택 | apps/web/src/arenaMenu.ts · apps/web/src/main.ts · apps/game-server/src/server.ts | tests/e2e/practice.ts · tests/integration/rooms.test.ts | 검증 완료 |
| ROOM-018 | 3 | 모드 선택 | apps/web/src/play.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 구현 완료 |
| ROOM-019 | 3 | 방 목록 | apps/web/src/play.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts | 구현 완료 |
| COM-001 | 4 | 일반 몸통 TTK 2~4초 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 구현 중 |
| COM-002 | 4 | ADS · 확대 시야와 표적 가시성 | apps/game-server/src/room.ts · apps/web/src/play.ts · apps/web/src/weaponView.ts · apps/web/src/view.ts | tests/unit/aim.test.ts · tests/e2e/run.ts · docs/measurements/aim-0.1.2.txt | 검증 완료 |
| COM-003 | 4 | 반동 | apps/game-server/src/room.ts · apps/web/src/play.ts | tests/unit/sim.test.ts | 구현 완료 |
| COM-004 | 4 | 이동 정확도 | apps/game-server/src/room.ts · apps/web/src/play.ts | tests/unit/sim.test.ts | 구현 완료 |
| COM-005 | 4 | 서버 장전 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| COM-006 | 4 | 탄약 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| COM-007 | 4 | 무기 교체 | apps/web/src/play.ts | tests/e2e/run.ts | 검증 완료 |
| COM-008 | 4 | 피격 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| COM-009 | 4 | 사망 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| COM-010 | 4 | 리스폰 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| COM-011 | 4 | 입력 즉시 발사 피드백 | apps/game-server/src/room.ts · apps/web/src/play.ts | tests/unit/sim.test.ts | 구현 완료 |
| COM-012 | 4 | 히트스캔 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| COM-013 | 4 | 코믹 투사체 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| COM-014 | 4 | 폭발 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| COM-015 | 4 | 발사 속도 검증 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| COM-016 | 4 | 일반·중화기·코믹·근접 초기 10종 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| COM-017 | 4 | 주먹 | 미정 | TEST_PLAN.md | 미구현 |
| COM-018 | 4 | 사물 공격 | apps/game-server/src/interaction.ts | tests/unit/sim.test.ts | 검증 완료 |
| WPN-001 | 4.2 | 돌격소총 | packages/game-config/index.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| WPN-002 | 4.2 | 기관단총 | packages/game-config/index.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| WPN-003 | 4.2 | 저격총 · 직접 헤드샷 100, 몸통 70 | packages/game-config/index.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts · tests/unit/motion.test.ts | 검증 완료 |
| WPN-004 | 4.2 | 산탄총 · 탄약 1개당 9발, 근거리 몸통 전탄 117 | packages/simulation/index.ts · apps/game-server/src/room.ts · apps/web/src/view.ts | tests/unit/sim.test.ts · tests/unit/motion.test.ts · tests/e2e/practice.ts | 검증 완료 |
| WPN-005 | 4.2 | 권총 | packages/game-config/index.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| WPN-006 | 4.2 | 미니건 | packages/game-config/index.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| WPN-007 | 4.2 | 로켓 발사기 | packages/game-config/index.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| WPN-008 | 4.2 | 바나나 발사기 | packages/game-config/index.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| WPN-009 | 4.2 | 프라이팬 | packages/game-config/index.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| WPN-010 | 4.2 | 야구방망이 | packages/game-config/index.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| FX-001 | 4.3 | 총기별 장전 애니메이션 | apps/web/src/view.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 중 |
| FX-002 | 4.3 | 총구 화염 | apps/web/src/view.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| FX-003 | 4.3 | 탄피 | apps/web/src/view.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| FX-004 | 4.3 | 벽 탄흔 | apps/web/src/view.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| FX-005 | 4.3 | 바닥 탄흔 | apps/web/src/view.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| FX-006 | 4.3 | 궤적 | apps/web/src/view.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| FX-007 | 4.3 | 재질별 도탄 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 구현 완료 |
| FX-008 | 4.3 | 폭발 충격파 | 미정 | TEST_PLAN.md | 미구현 |
| FX-009 | 4.3 | 화면 흔들림 | apps/web/src/view.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| FX-010 | 4.3 | 코믹 사망 | apps/web/src/view.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 중 |
| FX-011 | 4.3 | 래그돌 | 미정 | TEST_PLAN.md | 미구현 |
| FX-012 | 4.3 | 연속 처치 | apps/web/src/view.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| FX-013 | 4.3 | 재질별 벽 관통 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| FX-014 | 4.3 | 엄폐물 파괴 | apps/web/src/view.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 중 |
| FX-015 | 4.3 | 킬캠 | apps/web/src/view.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 중 |
| FX-016 | 4.3 | 사망 리플레이 | apps/web/src/view.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 중 |
| MOV-001 | 5 | 키보드·마우스 이동 | apps/web/src/play.ts | tests/e2e/run.ts | 검증 완료 |
| MOV-002 | 5 | 질주 | packages/simulation/index.ts | tests/unit/sim.test.ts | 검증 완료 |
| MOV-003 | 5 | 지상 슬라이딩과 감속 | packages/simulation/index.ts | tests/unit/sim.test.ts | 검증 완료 |
| MOV-004 | 5 | 버니합 및 속도 상한 | packages/simulation/index.ts · apps/web/src/play.ts | tests/unit/sim.test.ts | 구현 완료 |
| MOV-005 | 5 | 엎드리기 | packages/simulation/index.ts | tests/unit/sim.test.ts | 검증 완료 |
| MOV-006 | 5 | 앉기 | packages/simulation/index.ts · apps/web/src/play.ts | tests/unit/sim.test.ts | 구현 완료 |
| MOV-007 | 5 | 조용히 걷기 | packages/simulation/index.ts · apps/web/src/play.ts | tests/unit/sim.test.ts | 구현 완료 |
| MOV-008 | 5 | 좌우 기울이기와 충돌 | packages/simulation/index.ts | tests/unit/sim.test.ts | 검증 완료 |
| MOV-009 | 5 | 스태미나 없음·공중 대시와 벽 타기 제외 | packages/simulation/index.ts · apps/web/src/play.ts | tests/unit/sim.test.ts | 구현 완료 |
| MOV-010 | 5 | 후방 암살 조건 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 구현 중 |
| MOV-011 | 5 | 코믹 암살 애니메이션 | 미정 | TEST_PLAN.md | 미구현 |
| MOV-012 | 5 | 모든 키 재지정 | apps/web/src/ui.ts | tests/e2e/run.ts | 구현 중 |
| MOV-013 | 5 | 키 충돌 경고 | apps/web/src/ui.ts | tests/e2e/run.ts | 구현 완료 |
| MOV-014 | 5 | 포인터 잠금 해제 입력 초기화 | packages/simulation/index.ts · apps/web/src/play.ts | tests/unit/sim.test.ts | 구현 완료 |
| CAM-001 | 5 | 보행 흔들림 | apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| CAM-002 | 5 | 질주 FOV | apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| CAM-003 | 5 | 슬라이딩 높이 | apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| CAM-004 | 5 | 착지 충격 | apps/web/src/motion.ts · apps/web/src/view.ts | tests/unit/road.test.ts | 검증 완료 |
| CAM-005 | 5 | 속도선 | apps/web/src/motion.ts · apps/web/src/view.ts · apps/web/src/style.css | tests/unit/road.test.ts · tests/e2e/motion.mjs | 검증 완료 |
| CAM-006 | 5 | 피격 반동 | apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| CAM-007 | 5 | 탑승 3인칭 하차 1인칭 | apps/web/src/view.ts · apps/web/src/motion.ts | tests/unit/motion.test.ts · tests/e2e/motion.mjs | 검증 완료 |
| CAM-008 | 5 | 시점과 서버 충돌체 분리 | apps/web/src/view.ts · apps/web/src/motion.ts | tests/unit/motion.test.ts · tests/e2e/motion.mjs | 검증 완료 |
| PHY-001 | 6 | 넉백 | apps/game-server/src/interaction.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| PHY-002 | 6 | 상대 잡기 | apps/game-server/src/interaction.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| PHY-003 | 6 | 상대 던지기 | apps/game-server/src/interaction.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| PHY-004 | 6 | 로켓 점프 | apps/game-server/src/room.ts · packages/simulation/index.ts | tests/unit/sim.test.ts | 구현 완료 |
| PHY-005 | 6 | 미끄럼 | apps/game-server/src/room.ts · packages/simulation/index.ts | tests/unit/sim.test.ts | 구현 완료 |
| PHY-006 | 6 | 추락 튕김 | apps/game-server/src/room.ts · packages/simulation/index.ts | tests/unit/sim.test.ts | 구현 완료 |
| PHY-007 | 6 | 추락 구르기 | 미정 | TEST_PLAN.md | 미구현 |
| PHY-008 | 6 | 의자 집기·던지기 | apps/game-server/src/interaction.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| PHY-009 | 6 | 책상 집기·던지기 | apps/game-server/src/room.ts · packages/simulation/index.ts | tests/unit/sim.test.ts | 구현 완료 |
| PHY-010 | 6 | 쓰레기통 집기·던지기 | apps/game-server/src/room.ts · packages/simulation/index.ts | tests/unit/sim.test.ts | 구현 완료 |
| PHY-011 | 6 | 문 열기·닫기 | apps/game-server/src/interaction.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| PHY-012 | 6 | 문 발차기 파괴 | apps/game-server/src/interaction.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| PHY-013 | 6 | 밀치기 | apps/game-server/src/interaction.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 구현 중 |
| PHY-014 | 6 | 죽은 척 | apps/game-server/src/interaction.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 구현 중 |
| PHY-015 | 6 | 감정 표현 | apps/game-server/src/room.ts · packages/simulation/index.ts | tests/unit/sim.test.ts | 구현 완료 |
| PHY-016 | 6 | 도발 | apps/game-server/src/room.ts · packages/simulation/index.ts | tests/unit/sim.test.ts | 구현 완료 |
| PHY-017 | 6 | 소화기 사용 | apps/game-server/src/interaction.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 검증 완료 |
| PHY-018 | 6 | 벽 파괴 | 미정 | TEST_PLAN.md | 미구현 |
| PHY-019 | 6 | 바닥 파괴 | 미정 | TEST_PLAN.md | 미구현 |
| PHY-020 | 6 | 파괴 충돌체와 시각 동기화 | apps/game-server/src/interaction.ts · apps/game-server/src/room.ts | tests/unit/sim.test.ts | 구현 중 |
| PHY-021 | 6 | 플레이어 충돌 | apps/game-server/src/room.ts · packages/simulation/index.ts | tests/unit/sim.test.ts | 구현 완료 |
| VEH-001 | 6 | 자동차 | packages/game-config/index.ts · packages/simulation/index.ts · apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts · tests/unit/road.test.ts | 구현 중 |
| VEH-002 | 6 | 사무용 의자 | packages/game-config/index.ts · packages/simulation/index.ts · apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts · tests/unit/road.test.ts | 구현 중 |
| VEH-003 | 6 | 쇼핑카트 | packages/game-config/index.ts · packages/simulation/index.ts · apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts · tests/unit/road.test.ts | 구현 중 |
| VEH-004 | 6 | 전동 킥보드 | packages/game-config/index.ts · packages/simulation/index.ts · apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts · tests/unit/road.test.ts | 구현 중 |
| VEH-005 | 6 | 자전거 | packages/game-config/index.ts · packages/simulation/index.ts · apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts · tests/unit/road.test.ts | 구현 중 |
| VEH-006 | 6 | 스케이트보드 | packages/game-config/index.ts · packages/simulation/index.ts · apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts · tests/unit/road.test.ts | 구현 중 |
| VEH-007 | 6 | 오토바이 | packages/game-config/index.ts · packages/simulation/index.ts · apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts · tests/unit/road.test.ts | 구현 중 |
| VEH-008 | 6 | 골프 카트 | packages/game-config/index.ts · packages/simulation/index.ts · apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts · tests/unit/road.test.ts | 구현 중 |
| VEH-009 | 6 | 지게차 | packages/game-config/index.ts · packages/simulation/index.ts · apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts · tests/unit/road.test.ts | 구현 중 |
| VEH-010 | 6 | 로켓 추진 의자 | packages/game-config/index.ts · packages/simulation/index.ts · apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts · tests/unit/road.test.ts | 구현 중 |
| VEH-011 | 6 | 탑승 소유권·이탈 | packages/game-config/index.ts · packages/simulation/index.ts · apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts · tests/unit/road.test.ts | 검증 완료 |
| VEH-012 | 6 | 고유 속도·회전·조작감 | apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts | 구현 완료 |
| VEH-013 | 6 | 고유 모델 | apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts | 구현 완료 |
| VEH-014 | 6 | 충돌 및 중복 피해 방지 | packages/game-config/index.ts · packages/simulation/index.ts · apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts · tests/unit/road.test.ts | 검증 완료 |
| VEH-015 | 6 | 맵·모드별 배치 | apps/game-server/src/room.ts · apps/web/src/vehicles.ts | tests/unit/sim.test.ts | 구현 완료 |
| EVT-001 | 6 | 거대 머리 | apps/game-server/src/room.ts · apps/web/src/view.ts | tests/unit/sim.test.ts | 구현 완료 |
| EVT-002 | 6 | 무한 탄약 | apps/game-server/src/room.ts · apps/web/src/view.ts | tests/unit/sim.test.ts | 구현 완료 |
| EVT-003 | 6 | 바닥은 용암 | apps/game-server/src/room.ts · apps/web/src/view.ts | tests/unit/sim.test.ts | 구현 완료 |
| EVT-004 | 6 | 반동 폭주 | apps/game-server/src/room.ts · apps/web/src/view.ts | tests/unit/sim.test.ts | 구현 완료 |
| EVT-005 | 6 | 정전 | apps/game-server/src/room.ts · apps/web/src/view.ts | tests/unit/sim.test.ts | 구현 완료 |
| EVT-006 | 6 | 서버 무작위 시작·종료 | apps/game-server/src/room.ts · apps/web/src/view.ts | tests/unit/sim.test.ts | 구현 완료 |
| EVT-007 | 6 | 경쟁전 무작위 효과 제외 | 미정 | TEST_PLAN.md | 미구현 |
| MAP-001 | 7 | 가상 학교 스포츠 훈련장 | packages/game-config/school.ts · apps/web/src/campus | tests/unit/campus.test.ts · tests/e2e/campus.mjs | 검증 완료 |
| MAP-002 | 7 | 군사 기지 | packages/game-config/maps.ts · apps/web/src/court.ts | tests/unit/sim.test.ts | 구현 중 |
| MAP-003 | 7 | 건설 현장 | packages/game-config/maps.ts · apps/web/src/court.ts | tests/unit/sim.test.ts | 구현 중 |
| MAP-004 | 7 | 대형 사무실 | packages/game-config/maps.ts · apps/web/src/court.ts | tests/unit/sim.test.ts | 구현 중 |
| MAP-005 | 7 | 도심 번화가 | packages/game-config/maps.ts · apps/web/src/court.ts | tests/unit/sim.test.ts | 구현 중 |
| MAP-006 | 7 | 유리 파괴 후 통행 | packages/simulation/index.ts | tests/unit/sim.test.ts | 검증 완료 |
| MAP-007 | 7 | 실내외 이동 | apps/web/src/court.ts · packages/game-config/maps.ts | tests/unit/sim.test.ts | 구현 완료 |
| MAP-008 | 7 | 골목 | apps/web/src/court.ts · packages/game-config/maps.ts | tests/unit/sim.test.ts | 구현 완료 |
| MAP-009 | 7 | 차량 도로 | apps/web/src/court.ts · packages/game-config/maps.ts | tests/unit/sim.test.ts | 구현 완료 |
| MAP-010 | 7 | 높은 지형 | apps/web/src/court.ts · packages/game-config/maps.ts | tests/unit/sim.test.ts | 구현 완료 |
| MAP-011 | 7 | 옥상·건물 사이 이동 | packages/game-config/maps.ts · apps/web/src/court.ts | tests/unit/sim.test.ts | 구현 중 |
| MAP-012 | 7 | 추락 위험 | packages/game-config/maps.ts · apps/web/src/court.ts | tests/unit/sim.test.ts | 구현 중 |
| MAP-013 | 7 | 가상 폭발 가스통 | 미정 | TEST_PLAN.md | 미구현 |
| MAP-014 | 7 | 유리 파편 | apps/web/src/court.ts · packages/game-config/maps.ts | tests/unit/sim.test.ts | 구현 완료 |
| MAP-015 | 7 | 소화기 연기 | apps/web/src/court.ts · packages/game-config/maps.ts | tests/unit/sim.test.ts | 구현 완료 |
| MAP-016 | 7 | 자동차 경적 | 미정 | TEST_PLAN.md | 미구현 |
| MAP-017 | 7 | 물리 가구 | packages/game-config/maps.ts · apps/web/src/court.ts | tests/unit/sim.test.ts | 구현 중 |
| MAP-018 | 7 | 실시간 그림자 | apps/web/src/campus/school.ts · sky.ts | tests/e2e/campus.mjs · docs/screens/campus-0.1.4 | 검증 완료 |
| MAP-019 | 7 | 맑은 낮 | apps/web/src/campus/school.ts · sky.ts | tests/e2e/campus.mjs · docs/screens/campus-0.1.4 | 검증 완료 |
| MAP-020 | 7 | 노을 | apps/web/src/campus/school.ts · sky.ts | tests/e2e/campus.mjs · docs/screens/campus-0.1.4 | 검증 완료 |
| MAP-021 | 7 | 야간 | apps/web/src/campus/school.ts · sky.ts | tests/e2e/campus.mjs · docs/screens/campus-0.1.4 | 검증 완료 |
| MAP-022 | 7 | 비 | apps/web/src/campus/school.ts · sky.ts | tests/e2e/campus.mjs · docs/screens/campus-0.1.4 | 검증 완료 |
| MAP-023 | 7 | 서버 환경 설정 및 가독성 | packages/game-config/maps.ts · apps/web/src/court.ts | tests/unit/sim.test.ts | 구현 중 |
| MAP-024 | 7 | 시각 모델·충돌체·스폰·목표·파괴·안전 구역 분리 | packages/game-config/maps.ts · apps/web/src/court.ts | tests/unit/sim.test.ts | 구현 중 |
| MAP-025 | 7 | 맵 버전 및 충돌 해시 일치 | apps/web/src/court.ts · packages/game-config/maps.ts | tests/unit/sim.test.ts | 구현 완료 |
| MAP-026 | 7 | 중형 10인 규모·실제 학교 복제 및 민간인 제외 | apps/web/src/court.ts · packages/game-config/maps.ts | tests/unit/sim.test.ts | 구현 완료 |
| ECO-001 | 8 | 계정 레벨 | supabase/schema.sql · apps/web/src/account.ts | tests/security/db.test.ts | 구현 완료 |
| ECO-002 | 8 | 경험치 | supabase/schema.sql | tests/security/db.test.ts | 검증 완료 |
| ECO-003 | 8 | 업적 | supabase/schema.sql · apps/game-server/src/persistence.ts | tests/security/db.test.ts | 구현 중 |
| ECO-004 | 8 | 시즌 | supabase/schema.sql · apps/game-server/src/persistence.ts | tests/security/db.test.ts | 구현 중 |
| ECO-005 | 8 | 칭호 | 미정 | TEST_PLAN.md | 미구현 |
| ECO-006 | 8 | 총기 스킨 | supabase/schema.sql · apps/game-server/src/persistence.ts | tests/security/db.test.ts | 구현 중 |
| ECO-007 | 8 | 감정 표현 보상 | 미정 | TEST_PLAN.md | 미구현 |
| ECO-008 | 8 | 프로필 카드 | 미정 | TEST_PLAN.md | 미구현 |
| ECO-009 | 8 | 구매 | supabase/schema.sql · apps/web/src/account.ts | tests/security/db.test.ts | 구현 완료 |
| ECO-010 | 8 | 무료 보상 상자 | supabase/schema.sql · apps/web/src/account.ts | tests/security/db.test.ts | 구현 완료 |
| ECO-011 | 8 | 일반 재화 | supabase/schema.sql | tests/security/db.test.ts | 검증 완료 |
| ECO-012 | 8 | 희귀 재화 | supabase/schema.sql | tests/security/db.test.ts | 검증 완료 |
| ECO-013 | 8 | 일일 교체 상점 | supabase/schema.sql · apps/web/src/account.ts | tests/security/db.test.ts | 구현 완료 |
| ECO-014 | 8 | 경쟁전 티어 | 미정 | TEST_PLAN.md | 미구현 |
| ECO-015 | 8 | 경쟁전 점수 | 미정 | TEST_PLAN.md | 미구현 |
| ECO-016 | 8 | 전체 순위표 | 미정 | TEST_PLAN.md | 미구현 |
| ECO-017 | 8 | 친구 순위표 | 미정 | TEST_PLAN.md | 미구현 |
| ECO-018 | 8 | KDA | supabase/schema.sql · apps/web/src/account.ts | tests/security/db.test.ts | 구현 완료 |
| ECO-019 | 8 | 플레이 시간 | supabase/schema.sql · apps/web/src/account.ts | tests/security/db.test.ts | 구현 완료 |
| ECO-020 | 8 | 승률 | 미정 | TEST_PLAN.md | 미구현 |
| ECO-021 | 8 | 차량 충돌 처치 | 미정 | TEST_PLAN.md | 미구현 |
| ECO-022 | 8 | 최다 무기 | 미정 | TEST_PLAN.md | 미구현 |
| ECO-023 | 8 | 경기 기록 | supabase/schema.sql · apps/web/src/account.ts | tests/security/db.test.ts | 구현 완료 |
| ECO-024 | 8 | 보관함 | supabase/schema.sql · apps/web/src/account.ts | tests/security/db.test.ts | 구현 완료 |
| ECO-025 | 8 | 서버 보상 지급 | supabase/schema.sql · apps/web/src/account.ts | tests/security/db.test.ts | 구현 완료 |
| ECO-026 | 8 | 중복 구매 방지 | supabase/schema.sql · apps/web/src/account.ts | tests/security/db.test.ts | 구현 완료 |
| SOC-001 | 9 | 친구 추가 | apps/game-server/src/persistence.ts · apps/web/src/account.ts | tests/security/db.test.ts | 외부 설정 필요 |
| SOC-002 | 9 | 친구 삭제 | apps/game-server/src/persistence.ts · apps/web/src/account.ts | tests/security/db.test.ts | 외부 설정 필요 |
| SOC-003 | 9 | 친구 목록 | apps/game-server/src/persistence.ts · apps/web/src/account.ts | tests/security/db.test.ts | 외부 설정 필요 |
| SOC-004 | 9 | 파티 초대 | apps/game-server/src/party.ts | tests/integration/rooms.test.ts | 검증 완료 |
| SOC-005 | 9 | 파티 관리 | apps/game-server/src/party.ts · apps/web/src/play.ts | tests/integration/rooms.test.ts | 구현 중 |
| SOC-006 | 9 | 버그 신고 | apps/game-server/src/persistence.ts · apps/web/src/account.ts | tests/security/db.test.ts | 외부 설정 필요 |
| SOC-007 | 9 | 패치노트 | CHANGELOG.md | TEST_PLAN.md | 구현 중 |
| SOC-008 | 9 | 튜토리얼 | 미정 | TEST_PLAN.md | 미구현 |
| SOC-009 | 9 | 총기 테스트 사격장 | apps/game-server/src/room.ts · apps/web/src/play.ts | tests/e2e/run.ts | 검증 완료 |
| SOC-010 | 9 | 개인 비공개 연습 | apps/game-server/src/room.ts · apps/web/src/play.ts | tests/e2e/run.ts | 검증 완료 |
| UI-001 | 9 | PC 게임 전용 시각 디자인 | apps/web/src/main.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 중 |
| UI-002 | 9 | 시작·로그인 및 오류 안내 | apps/web/src/account.ts | tests/security/db.test.ts | 외부 설정 필요 |
| UI-003 | 9 | 실시간 로비 3D 캐릭터 | apps/web/src/render.ts · apps/web/src/main.ts | tests/e2e/run.ts | 검증 완료 |
| UI-004 | 9 | 로비 감정 표현 | apps/web/src/main.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| UI-005 | 9 | 파티원 동시 표시 | apps/web/src/main.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| UI-006 | 9 | 친구·초대 메뉴 | apps/web/src/account.ts | tests/security/db.test.ts | 외부 설정 필요 |
| UI-007 | 9 | 티어 표시 | 미정 | TEST_PLAN.md | 미구현 |
| UI-008 | 9 | 방 목록 및 매칭 화면 | apps/web/src/main.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| UI-009 | 9 | 상점 및 보관함 화면 | apps/web/src/account.ts | tests/security/db.test.ts | 외부 설정 필요 |
| UI-010 | 9 | 상자 개봉 화면 | apps/web/src/account.ts | tests/security/db.test.ts | 외부 설정 필요 |
| UI-011 | 9 | 훈련장 바로 입장 | apps/web/src/render.ts · apps/web/src/main.ts | tests/e2e/run.ts | 검증 완료 |
| UI-012 | 9 | 최근 경기 표시 | apps/web/src/account.ts | tests/security/db.test.ts | 외부 설정 필요 |
| UI-013 | 9 | 시즌·공지 | 미정 | TEST_PLAN.md | 미구현 |
| UI-014 | 9 | 3D 총기 회전 미리보기 | apps/web/src/main.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| UI-015 | 9 | 업적·칭호 메뉴 | apps/web/src/account.ts | tests/security/db.test.ts | 외부 설정 필요 |
| UI-016 | 9 | 방 설정 화면 | apps/web/src/main.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| UI-017 | 9 | 로딩·준비 화면 | apps/web/src/main.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| UI-018 | 9 | 점수판 | apps/web/src/main.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| UI-019 | 9 | 일시 메뉴 | apps/web/src/main.ts · apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| HUD-001 | 9 | 좌상단 미니맵 | apps/web/src/play.ts | tests/e2e/run.ts · 사격장 캡처 | 검증 완료 |
| HUD-002 | 9 | 상단 점수 | apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| HUD-003 | 9 | 남은 시간 | apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| HUD-004 | 9 | 나침반 | apps/web/src/play.ts | tests/e2e/run.ts · 사격장 캡처 | 검증 완료 |
| HUD-005 | 9 | 체력 · 시작 및 리스폰 100 | packages/game-config/index.ts · apps/web/src/main.ts · apps/web/src/play.ts | tests/unit/sim.test.ts · tests/e2e/practice.ts | 검증 완료 |
| HUD-006 | 9 | 장착 무기 | apps/web/src/play.ts | tests/e2e/run.ts · 사격장 캡처 | 검증 완료 |
| HUD-007 | 9 | 현재 탄약 | apps/web/src/play.ts | tests/e2e/run.ts · 사격장 캡처 | 검증 완료 |
| HUD-008 | 9 | 예비 탄약 | apps/web/src/play.ts | tests/e2e/run.ts · 사격장 캡처 | 검증 완료 |
| HUD-009 | 9 | 조준점 | apps/web/src/play.ts · apps/web/index.html · apps/web/src/style.css | tests/e2e/run.ts · docs/screens/aim-standard.png · docs/screens/aim-precision.png | 검증 완료 |
| HUD-010 | 9 | 헤드샷 표시 | apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| HUD-011 | 9 | 팀원 위치 | apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| HUD-012 | 9 | 상호작용 안내 | apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| HUD-013 | 9 | 핑 | apps/web/src/play.ts | tests/e2e/run.ts · 사격장 캡처 | 검증 완료 |
| HUD-014 | 9 | FPS | apps/web/src/play.ts | tests/e2e/run.ts · 사격장 캡처 | 검증 완료 |
| END-001 | 9 | 승리팀 단체 등장 | apps/web/src/play.ts · apps/web/src/replay.ts | tests/unit/render.test.ts | 구현 중 |
| END-002 | 9 | 최고 플레이 | apps/web/src/play.ts · apps/web/src/replay.ts | tests/unit/render.test.ts | 구현 중 |
| END-003 | 9 | 웃긴 장면 | apps/web/src/play.ts · apps/web/src/replay.ts | tests/unit/render.test.ts | 구현 중 |
| END-004 | 9 | 상세 통계 | apps/web/src/play.ts · apps/web/src/replay.ts | tests/unit/render.test.ts | 구현 중 |
| END-005 | 9 | 경험치 연출 | 미정 | TEST_PLAN.md | 미구현 |
| END-006 | 9 | 재화 연출 | 미정 | TEST_PLAN.md | 미구현 |
| END-007 | 9 | 다음 경기 빠른 참가 | apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| END-008 | 9 | 로비 복귀 | apps/web/src/play.ts | tests/e2e/run.ts | 구현 완료 |
| SET-001 | 9 | 그래픽 프리셋 | 미정 | TEST_PLAN.md | 미구현 |
| SET-002 | 9 | 해상도 및 배율 | apps/web/src/ui.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SET-003 | 9 | FPS 제한 | apps/web/src/ui.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SET-004 | 9 | 그림자 | apps/web/src/ui.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SET-005 | 9 | 텍스처 | 미정 | TEST_PLAN.md | 미구현 |
| SET-006 | 9 | 파티클 및 이펙트 | 미정 | TEST_PLAN.md | 미구현 |
| SET-007 | 9 | 물리 효과 품질 | 미정 | TEST_PLAN.md | 미구현 |
| SET-008 | 9 | 마우스 감도 | apps/web/src/ui.ts · apps/web/src/play.ts · apps/web/src/motion.ts | tests/unit/motion.test.ts · tests/e2e/practice.ts | 검증 완료 |
| SET-009 | 9 | ADS 감도 | apps/web/src/ui.ts · apps/web/src/play.ts · apps/web/src/motion.ts | tests/unit/motion.test.ts · tests/e2e/practice.ts | 검증 완료 |
| SET-010 | 9 | 조준점 | apps/web/src/ui.ts | tests/e2e/run.ts | 구현 중 |
| SET-011 | 9 | 조작키 | apps/web/src/ui.ts | tests/e2e/run.ts | 구현 중 |
| SET-012 | 9 | 흔들림 강도 | apps/web/src/ui.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SET-013 | 9 | 모션 블러 | 미정 | TEST_PLAN.md | 미구현 |
| SET-014 | 9 | 블룸 및 후처리 | 미정 | TEST_PLAN.md | 미구현 |
| SET-015 | 9 | 마스터 볼륨 | apps/web/src/ui.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SET-016 | 9 | 개별 볼륨 | apps/web/src/ui.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SET-017 | 9 | 전체화면 | apps/web/src/ui.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SET-018 | 9 | 네트워크 상태 표시 | apps/web/src/ui.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SET-019 | 9 | 사용자별 설정 저장 | apps/web/src/ui.ts | tests/e2e/run.ts | 구현 중 |
| SND-001 | 10 | 총기별 발사음 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SND-002 | 10 | 거리 변화 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SND-003 | 10 | 표면별 발소리 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 중 |
| SND-004 | 10 | 3D 공간 음향 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SND-005 | 10 | 유리 파괴 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 중 |
| SND-006 | 10 | 물체 충돌 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 중 |
| SND-007 | 10 | 폭발 후 이명 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SND-008 | 10 | 차량 엔진 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 중 |
| SND-009 | 10 | 코믹 무기 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SND-010 | 10 | 프라이팬 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SND-011 | 10 | 코믹 추락 및 충돌 | 미정 | TEST_PLAN.md | 미구현 |
| SND-012 | 10 | 헤드샷 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SND-013 | 10 | 저체력 심장 박동 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SND-014 | 10 | 로비 BGM | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SND-015 | 10 | 전술 FPS 음악 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 중 |
| SND-016 | 10 | 종료 직전 음악 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SND-017 | 10 | 승리 음악 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SND-018 | 10 | 패배 음악 | apps/web/src/audio.ts · apps/web/src/view.ts | tests/e2e/run.ts | 구현 완료 |
| SND-019 | 10 | 캐릭터별 코믹 대사 | 미정 | TEST_PLAN.md | 미구현 |
| SND-020 | 10 | 암살 대사 | 미정 | TEST_PLAN.md | 미구현 |
| SND-021 | 10 | 도발 대사 | 미정 | TEST_PLAN.md | 미구현 |
| CHAT-001 | 10 | 전체 텍스트 | apps/game-server/src/server.ts · apps/web/src/play.ts | tests/integration/rooms.test.ts | 구현 완료 |
| CHAT-002 | 10 | 팀 채팅 | apps/game-server/src/server.ts | tests/integration/rooms.test.ts | 구현 중 |
| CHAT-003 | 10 | 차단 | apps/game-server/src/server.ts · apps/web/src/play.ts | tests/integration/rooms.test.ts | 구현 완료 |
| CHAT-004 | 10 | 스팸 제한 | apps/game-server/src/server.ts | tests/integration/rooms.test.ts | 구현 중 |
| CHAT-005 | 10 | XSS 방지 | apps/game-server/src/server.ts · apps/web/src/play.ts | tests/integration/rooms.test.ts | 구현 완료 |
| CHAT-006 | 10 | 실시간 음성 제외 | apps/game-server/src/server.ts · apps/web/src/play.ts | tests/integration/rooms.test.ts | 구현 완료 |
| REP-001 | 10 | 스냅샷 기록 | apps/web/src/play.ts | tests/unit/render.test.ts | 구현 완료 |
| REP-002 | 10 | 이벤트 재생 | apps/web/src/replay.ts · apps/web/src/play.ts | tests/unit/render.test.ts | 구현 중 |
| REP-003 | 10 | 판정 분리 및 권한 보호 | apps/web/src/replay.ts · apps/web/src/play.ts | tests/unit/render.test.ts | 구현 중 |
| REP-004 | 10 | 연속 처치·도움 선정 | apps/web/src/replay.ts · apps/web/src/play.ts | tests/unit/render.test.ts | 구현 중 |
| REP-005 | 10 | 코믹 장면 선정 | apps/web/src/replay.ts · apps/web/src/play.ts | tests/unit/render.test.ts | 구현 중 |
| NET-001 | 11–12 | Three.js | apps/web/src/render.ts | tests/e2e/run.ts | 검증 완료 |
| NET-002 | 11–12 | Rapier WASM | packages/simulation/index.ts | tests/unit/sim.test.ts | 검증 완료 |
| NET-003 | 11–12 | 서버 권위형 전용 서버 | apps/game-server/src/room.ts · packages/protocol/index.ts | tests/unit/sim.test.ts · tests/integration/rooms.test.ts | 검증 완료 |
| NET-004 | 11–12 | 방별 상태 격리 | apps/game-server/src/server.ts | tests/load/run.ts | 검증 완료 |
| NET-005 | 11–12 | 고정 64Hz | apps/game-server/src/room.ts · apps/game-server/src/server.ts | tests/load/run.ts | 구현 중 |
| NET-006 | 11–12 | 20명 2방 동시 | apps/game-server/src/server.ts | tests/load/run.ts | 검증 완료 |
| NET-007 | 11–12 | 실시간 DB 분리 | apps/game-server/src/server.ts · apps/game-server/src/room.ts · apps/web/src/play.ts | tests/load/run.ts | 구현 완료 |
| NET-008 | 11–12 | 렌더·입력·수신·틱·전송 독립 | apps/game-server/src/server.ts · apps/game-server/src/room.ts · apps/web/src/play.ts | tests/load/run.ts | 구현 완료 |
| NET-009 | 11–12 | 입력 순번 | apps/game-server/src/room.ts · packages/protocol/index.ts | tests/unit/sim.test.ts · tests/integration/rooms.test.ts | 검증 완료 |
| NET-010 | 11–12 | 서버 틱 번호 | apps/game-server/src/room.ts · packages/protocol/index.ts | tests/unit/sim.test.ts · tests/integration/rooms.test.ts | 검증 완료 |
| NET-011 | 11–12 | 바이너리 직렬화 | apps/game-server/src/room.ts · packages/protocol/index.ts | tests/unit/sim.test.ts · tests/integration/rooms.test.ts | 검증 완료 |
| NET-012 | 11–12 | 스냅샷 버전 | apps/game-server/src/room.ts · packages/protocol/index.ts | tests/unit/sim.test.ts · tests/integration/rooms.test.ts | 검증 완료 |
| NET-013 | 11–12 | ACK 기반 델타 | apps/game-server/src/room.ts · packages/protocol/index.ts | tests/unit/sim.test.ts · tests/integration/rooms.test.ts · tests/unit/transport.test.ts | 검증 완료 |
| NET-014 | 11–12 | 전체 상태 복구 | apps/game-server/src/server.ts · apps/game-server/src/room.ts · apps/web/src/play.ts | tests/load/run.ts | 구현 완료 |
| NET-015 | 11–12 | 패킷 크기 제한 | apps/game-server/src/room.ts · apps/game-server/src/server.ts | tests/load/run.ts · tests/unit/transport.test.ts | 구현 중 |
| NET-016 | 11–12 | 연결 감시 | apps/game-server/src/server.ts · apps/web/src/connection.ts · apps/web/src/play.ts | tests/unit/connection.test.ts · tests/e2e/stall.ts | 검증 완료 |
| NET-017 | 11–12 | 클라이언트 이동 예측 | apps/web/src/play.ts | tests/load/network.ts | 구현 완료 |
| NET-018 | 11–12 | 서버 보정 및 미확인 입력 재적용 | apps/web/src/play.ts · apps/web/src/motion.ts | tests/load/network.ts · tests/unit/road.test.ts | 검증 완료 |
| NET-019 | 11–12 | 원격 보간 | apps/web/src/play.ts · apps/web/src/motion.ts | tests/unit/road.test.ts · tests/unit/motion.test.ts | 검증 완료 |
| NET-020 | 11–12 | 서버 지연 보상 | apps/game-server/src/room.ts · apps/game-server/src/server.ts | tests/load/run.ts | 구현 중 |
| NET-021 | 11–12 | 입력 만료 | apps/game-server/src/server.ts · apps/game-server/src/room.ts · apps/web/src/play.ts | tests/load/run.ts | 구현 완료 |
| NET-022 | 11–12 | 60초 재접속 | apps/game-server/src/room.ts | tests/load/lifecycle.ts · tests/integration/rooms.test.ts | 검증 완료 |
| NET-023 | 11–12 | 재접속 증명과 세션 복원 | apps/game-server/src/room.ts | tests/load/lifecycle.ts · tests/integration/rooms.test.ts | 검증 완료 |
| NET-024 | 11–12 | 백오프·수동 종료·만료 안내 | apps/game-server/src/server.ts · apps/game-server/src/room.ts · apps/web/src/play.ts | tests/load/run.ts | 구현 완료 |
| NET-025 | 11–12 | 전송 대기열 제한 | apps/game-server/src/room.ts · apps/game-server/src/server.ts | tests/load/run.ts | 구현 중 |
| NET-026 | 11–12 | 제한된 catch-up | apps/game-server/src/server.ts · apps/game-server/src/room.ts · apps/web/src/play.ts | tests/load/run.ts | 구현 완료 |
| NET-027 | 11–12 | 타이머·소켓·객체 해제 | apps/game-server/src/room.ts · apps/game-server/src/server.ts | tests/load/run.ts | 구현 중 |
| NET-028 | 11–12 | 이벤트 식별자 | apps/game-server/src/server.ts · apps/game-server/src/room.ts · apps/web/src/play.ts | tests/load/run.ts | 구현 완료 |
| NET-029 | 11–12 | RTT 측정 | apps/game-server/src/server.ts | tests/load/run.ts | 검증 완료 |
| NET-030 | 11–12 | 위치·회전 양자화 | apps/game-server/src/room.ts · packages/protocol/index.ts | tests/unit/sim.test.ts · tests/integration/rooms.test.ts | 검증 완료 |
| GFX-001 | 13 | 프러스텀 컬링 | apps/web/src/view.ts · apps/web/src/main.ts | tests/e2e/run.ts | 구현 완료 |
| GFX-002 | 13 | GPU 인스턴싱 | apps/web/src/court.ts · apps/web/src/campus/kit.ts | tests/unit/render.test.ts | 검증 완료 |
| GFX-003 | 13 | 텍스처 압축 | scripts/campus-art.mjs · apps/web/src/campus/assets.ts | tests/security/basis.test.ts · tests/unit/campus.test.ts | 검증 완료 |
| GFX-004 | 13 | 탄피 풀 | apps/web/src/view.ts · apps/web/src/main.ts | tests/e2e/run.ts | 구현 완료 |
| GFX-005 | 13 | 파티클 풀 | apps/web/src/view.ts · apps/web/src/main.ts | tests/e2e/run.ts | 구현 완료 |
| GFX-006 | 13 | 파괴 잔해 정리 | apps/web/src/view.ts · apps/web/src/main.ts | tests/e2e/run.ts | 구현 완료 |
| GFX-007 | 13 | 물리 개수 제한 | apps/web/src/view.ts · apps/web/src/rig.ts | tests/unit/render.test.ts | 구현 중 |
| GFX-008 | 13 | 자동 해상도 | apps/web/src/view.ts · apps/web/src/main.ts | tests/e2e/run.ts | 구현 완료 |
| GFX-009 | 13 | GPU 해제 | apps/web/src/view.ts · apps/web/src/rig.ts | tests/unit/render.test.ts | 구현 중 |
| GFX-010 | 13 | 중복 로딩 방지 | apps/web/src/view.ts · apps/web/src/rig.ts | tests/unit/render.test.ts | 구현 중 |
| GFX-011 | 13 | 무료 GLB/glTF | apps/web/src/campus/assets.ts · apps/web/src/campus/interiors.ts | tests/unit/campus.test.ts · tests/e2e/campus.mjs | 검증 완료 |
| GFX-012 | 13 | 무료 음원 | 미정 | TEST_PLAN.md | 미구현 |
| GFX-013 | 13 | 라이선스 검증과 레지스트리 | assets/manifest.json · ASSET_LICENSES.md · scripts/licenses.mjs | npm run build | 검증 완료 |
| GFX-014 | 13 | 동일 판정·외형 애니메이션 | apps/web/src/view.ts · apps/web/src/rig.ts | tests/unit/render.test.ts | 구현 중 |
| GFX-015 | 13 | 클라이언트 시각 효과 분리 | apps/web/src/view.ts · apps/web/src/main.ts | tests/e2e/run.ts | 구현 완료 |
| DB-001 | 14 | Supabase Auth | apps/game-server/src/auth.ts · apps/web/src/account.ts | tests/security/auth.test.ts | 외부 설정 필요 |
| DB-002 | 14 | PostgreSQL | apps/game-server/src/auth.ts · apps/web/src/account.ts | tests/security/auth.test.ts | 외부 설정 필요 |
| DB-003 | 14 | 익명 로그인 | apps/game-server/src/auth.ts · apps/web/src/account.ts | tests/security/auth.test.ts | 외부 설정 필요 |
| DB-004 | 14 | 이메일 로그인·회원가입 | apps/game-server/src/auth.ts · apps/web/src/account.ts | tests/security/auth.test.ts | 외부 설정 필요 |
| DB-005 | 14 | 소셜 로그인 | apps/game-server/src/auth.ts · apps/web/src/account.ts | tests/security/auth.test.ts | 외부 설정 필요 |
| DB-006 | 14 | 게스트 전환 및 중복 방지 | apps/game-server/src/auth.ts · apps/web/src/account.ts | tests/security/auth.test.ts | 외부 설정 필요 |
| DB-007 | 14 | 소유권 RLS | supabase/schema.sql · apps/game-server/src/persistence.ts | tests/security/db.test.ts · 격리 DB | 검증 완료 |
| DB-008 | 14 | 테이블별 권한 분리 | supabase/schema.sql · apps/game-server/src/persistence.ts | tests/security/db.test.ts · 격리 DB | 검증 완료 |
| DB-009 | 14 | 공개 프로필 접근 제한 | 미정 | TEST_PLAN.md | 미구현 |
| DB-010 | 14 | 서버 전용 재화·전적·티어·권한 | supabase/schema.sql · apps/game-server/src/persistence.ts | tests/security/db.test.ts | 구현 중 |
| DB-011 | 14 | 멱등 경기 정산 | supabase/schema.sql · apps/game-server/src/persistence.ts | tests/security/db.test.ts · 격리 DB | 검증 완료 |
| DB-012 | 14 | 원자 구매 | supabase/schema.sql · apps/game-server/src/persistence.ts | tests/security/db.test.ts · 격리 DB | 검증 완료 |
| DB-013 | 14 | 상자 원자 지급 | supabase/schema.sql · apps/game-server/src/persistence.ts | tests/security/db.test.ts · 격리 DB | 검증 완료 |
| DB-014 | 14 | DB 장애 재시도 및 복구 | supabase/schema.sql · apps/game-server/src/persistence.ts | tests/security/db.test.ts | 구현 중 |
| DB-015 | 14 | 경기 결과 저장 | supabase/schema.sql · apps/game-server/src/persistence.ts | tests/security/db.test.ts · 격리 DB | 검증 완료 |
| DB-016 | 14 | 영구 친구 관계 | supabase/schema.sql · apps/game-server/src/persistence.ts | tests/security/db.test.ts | 구현 중 |
| DB-017 | 14 | 관리자 작업 감사 | supabase/schema.sql · apps/game-server/src/persistence.ts | tests/security/db.test.ts | 구현 중 |
| SEC-001 | 14–15 | JWT 서명 및 만료 | apps/game-server/src/auth.ts | tests/security/auth.test.ts · tests/e2e/authenticated.ts | 검증 완료 |
| SEC-002 | 14–15 | 세션 관리 | apps/game-server/src/server.ts · apps/web/src/account.ts · apps/web/src/play.ts | tests/integration/sessions.test.ts · tests/e2e/custom.ts | 구현 중 |
| SEC-003 | 14–15 | 입력 검증 | apps/game-server/src/server.ts | tests/integration/rooms.test.ts | 구현 중 |
| SEC-004 | 14–15 | 요청 빈도 제한 | apps/game-server/src/server.ts | tests/integration/rooms.test.ts | 구현 중 |
| SEC-005 | 14–15 | SQL 주입 방지 | apps/game-server/src/persistence.ts | tests/security/db.test.ts | 구현 완료 |
| SEC-006 | 14–15 | 출처 허용 목록 | apps/game-server/src/server.ts | tests/integration/rooms.test.ts | 검증 완료 |
| SEC-007 | 14–15 | HTTPS/WSS | docs/DEPLOYMENT.md | TEST_PLAN.md | 외부 설정 필요 |
| SEC-008 | 14–15 | 서버 비밀 분리 | .gitignore · scripts/scan.mjs | npm run scan | 구현 완료 |
| SEC-009 | 14–15 | 환경 파일 제외 | .gitignore | npm run scan | 검증 완료 |
| SEC-010 | 14–15 | 소스·번들 및 Git 비밀 검사 | .gitignore · scripts/scan.mjs | npm run scan | 구현 완료 |
| SEC-011 | 14–15 | 서버 권한 검증 | apps/game-server/src/server.ts | tests/integration/rooms.test.ts | 구현 중 |
| SEC-012 | 14–15 | 변조 결과 거부 | apps/game-server/src/server.ts | tests/integration/rooms.test.ts | 검증 완료 |
| SEC-013 | 14–15 | 플레이어 신고 및 경기 ID | apps/web/src/account.ts · apps/game-server/src/persistence.ts | tests/security/db.test.ts | 외부 설정 필요 |
| SEC-014 | 14–15 | 관리자 검토 | 미정 | TEST_PLAN.md | 미구현 |
| SEC-015 | 14–15 | 개인정보 최소화·비침습 | apps/game-server/src/server.ts | tests/integration/rooms.test.ts | 구현 중 |
| SEC-016 | 14–15 | 채팅 악용 대응 | apps/game-server/src/server.ts | tests/integration/rooms.test.ts | 구현 중 |
| OPS-001 | 15–17 | 관리자 실시간 접속자 | 미정 | TEST_PLAN.md | 미구현 |
| OPS-002 | 15–17 | 관리자 재화 | 미정 | TEST_PLAN.md | 미구현 |
| OPS-003 | 15–17 | 관리자 아이템 | 미정 | TEST_PLAN.md | 미구현 |
| OPS-004 | 15–17 | 오류 로그 | 미정 | TEST_PLAN.md | 미구현 |
| OPS-005 | 15–17 | 정지 및 해제 | 미정 | TEST_PLAN.md | 미구현 |
| OPS-006 | 15–17 | 관리자 접근 제한 | 미정 | TEST_PLAN.md | 미구현 |
| OPS-007 | 15–17 | Oracle 무료 VM 조건·실측 | docs/DEPLOYMENT.md | TEST_PLAN.md | 외부 설정 필요 |
| OPS-008 | 15–17 | 정적 웹 무료 플랜 확인 | docs/DEPLOYMENT.md | TEST_PLAN.md | 외부 설정 필요 |
| OPS-009 | 15–17 | Supabase 무료 한도 확인 | docs/DEPLOYMENT.md | TEST_PLAN.md | 외부 설정 필요 |
| OPS-010 | 15–17 | 사용량 경고·백업 | 미정 | TEST_PLAN.md | 미구현 |
| OPS-011 | 15–17 | 상태 확인 | apps/game-server/src/server.ts | tests/e2e/run.ts | 검증 완료 |
| OPS-012 | 15–17 | 정상 종료 | apps/game-server/src/main.ts · apps/game-server/src/server.ts | tests/integration/dedicated.test.ts | 검증 완료 |
| OPS-013 | 15–17 | 재배포 절차 | docs/DEPLOYMENT.md · README.md | TEST_PLAN.md | 구현 중 |
| OPS-014 | 15–17 | 최소 포트·SSH 권한 | docs/DEPLOYMENT.md · README.md | TEST_PLAN.md | 구현 중 |
| OPS-015 | 15–17 | 서버 관측 | apps/game-server/src/main.ts · apps/game-server/src/server.ts | tests/integration/dedicated.test.ts · tests/e2e/release.ts | 검증 완료 |
| OPS-016 | 15–17 | 웹 배포 · Vercel 개인 사격장 공개, 멀티플레이 미연결 | docs/DEPLOYMENT.md | tests/e2e/practice.ts | 구현 중 |
| OPS-017 | 15–17 | 운영 및 실행 문서 | docs/DEPLOYMENT.md · README.md | TEST_PLAN.md | 구현 중 |
| OPS-018 | 15–17 | 모노레포 및 공통 타입 | package.json · packages/ | npm run build | 검증 완료 |
| OPS-019 | 15–17 | 개발 지침·인계 | AGENTS.md · DEVELOPMENT_LOG.md | TEST_PLAN.md | 구현 완료 |
| QA-001 | 18–19 | 10인 동기화 | tests/integration/rooms.test.ts | npm test | 검증 완료 |
| QA-002 | 18–19 | 20인 2방 30분 | tests/load/run.ts | PERFORMANCE_REPORT.md | 구현 중 |
| QA-003 | 18–19 | 고핑·손실·지터 | tests/load/network.ts | docs/measurements/network-0.1.5.json | 구현 중 |
| QA-004 | 18–19 | 최대 폭발·차량·파괴 | tests/unit/road.test.ts | 실험용 10대 동시 주행만 수행 | 구현 중 |
| QA-005 | 18–19 | 5·30·59·61초 복구 | tests/load/lifecycle.ts | docs/measurements/lifecycle.json | 검증 완료 |
| QA-006 | 18–19 | 24시간 메모리 | tests/load/lifecycle.ts | 40회만 수행 | 구현 중 |
| QA-007 | 18–19 | 저사양 1080p | 미정 | TEST_PLAN.md | 미구현 |
| QA-008 | 18–19 | 고사양 파티클 | 미정 | TEST_PLAN.md | 미구현 |
| QA-009 | 18–19 | 10회 중복 정산 | supabase/schema.sql | tests/security/db.test.ts | 검증 완료 |
| QA-010 | 18–19 | 저장 실패 복구 | apps/game-server/src/persistence.ts | tests/security/db.test.ts | 구현 중 |
| QA-011 | 18–19 | 변조 요청 거부 | apps/game-server/src/server.ts | tests/integration/rooms.test.ts | 검증 완료 |
| QA-012 | 18–19 | 6모드 완주 | apps/game-server/src/room.ts | tests/unit/sim.test.ts | 구현 중 |
| QA-013 | 18–19 | 설정 복원 | apps/web/src/ui.ts · apps/web/src/main.ts | tests/e2e/practice.ts · 감도와 맵, 날씨 | 구현 중 |
| QA-014 | 18–19 | 에셋 감사 | scripts/licenses.mjs | npm run build | 구현 중 |
| QA-015 | 18–19 | 실사용자 경기 | 미정 | TEST_PLAN.md | 미구현 |
| QA-016 | 18–19 | 1·2·5·10·20명 가상 클라이언트 | tests/load/run.ts | docs/measurements/ | 검증 완료 |
| QA-017 | 18–19 | 반복 방 수명 | tests/load/lifecycle.ts | docs/measurements/lifecycle.json | 검증 완료 |
| QA-018 | 18–19 | 5대5 첫 경기 시작부터 종료 | tests/integration/rooms.test.ts | npm test | 검증 완료 |
| REV-001 | 0.1.2 | 10종 고유 외형 보강 | apps/web/src/models.ts · apps/web/src/weaponView.ts | tests/unit/aim.test.ts · tests/e2e/motion.mjs | 구현 완료 |
| REV-002 | 0.1.2 | 저격총 볼트 동작 | apps/web/src/view.ts · apps/web/src/weaponView.ts | tests/unit/motion.test.ts · tests/e2e/motion.mjs | 검증 완료 |
| REV-003 | 0.1.2 | 산탄총 펌프 동작 | apps/web/src/view.ts · apps/web/src/weaponView.ts | tests/unit/motion.test.ts · tests/e2e/motion.mjs | 검증 완료 |
| REV-004 | 0.1.2–0.1.5 | 끊김과 순간이동 원인 분석 및 수정 | packages/simulation/index.ts · apps/web/src/play.ts · apps/web/src/motion.ts · apps/web/src/connection.ts | tests/unit/motion.test.ts · tests/unit/road.test.ts · tests/load/network.ts · tests/e2e/stall.ts | 구현 중 |
| REV-005 | 0.1.4 | 중앙 코트, 관람석, 골대, 창과 트러스 | apps/web/src/campus/gym.ts | tests/e2e/campus.mjs | 검증 완료 |
| REV-006 | 0.1.4 | 교실과 채광 복도, 사물함·게시판·학교 표지 | apps/web/src/campus/shell.ts · interiors.ts · atlas.ts | tests/e2e/campus.mjs | 검증 완료 |
| REV-007 | 0.1.4 | 도서관·급식실·휴게실·안내 로비 | apps/web/src/campus/interiors.ts | tests/e2e/campus.mjs | 검증 완료 |
| REV-008 | 0.1.4 | 두 계단과 상부 관람 통로 왕복 | apps/web/src/campus/shell.ts · packages/game-config/school.ts | tests/unit/campus.test.ts | 검증 완료 |
| REV-009 | 0.1.4 | 재질별 표면·접지 그림자·창틀 투영·반사 환경 | apps/web/src/campus/kit.ts · school.ts | tests/e2e/campus.mjs | 검증 완료 |
| REV-010 | 0.1.4 | 메시 압축과 정적 배치, 방 가시성과 책 디테일 전환 | apps/web/src/campus/kit.ts · assets.ts | tests/unit/campus.test.ts | 검증 완료 |
| REV-011 | 0.1.4 | 구름 밀도 및 조명 시뮬레이션, 창밖·하늘 4개 환경 | apps/web/src/campus/sky.ts | tests/e2e/campus.mjs | 검증 완료 |
| REV-012 | 0.1.4 | 실제 로비와 인게임 변경 전후 캡처 | apps/web/src/campus/school.ts | tests/e2e/campus.mjs · docs/screens/campus-0.1.4 | 검증 완료 |
| REV-013 | 0.1.4 | 실제 GPU와 20인 회선에서 동등한 프레임·체감 지연 | apps/web/src/campus/school.ts · packages/simulation | PERFORMANCE_REPORT.md | 구현 중 |

## 0.1.6 · 친구 대전과 독립 서버
| ID | 절 | 요구사항 | 구현 파일 | 테스트 | 상태 |
|---|---|---|---|---|---|
| MP-001 | 0.1.6 | 비공개 2대2 및 5대5, 정원, 준비 취소, 5초 카운트다운 | apps/game-server/src/room.ts · apps/web/src/custom.ts | tests/integration/rooms.test.ts | 검증 완료 |
| MP-002 | 0.1.6 | 팀별 명단·빈자리·준비·초대 링크·닉네임 참가 | apps/web/src/custom.ts · apps/web/src/main.ts | tests/e2e/custom.ts | 검증 완료 |
| MP-003 | 0.1.6 | 빈자리 이동과 방장 양 팀 교환 | apps/web/src/custom.ts · apps/game-server/src/room.ts | tests/integration/rooms.test.ts · tests/e2e/custom.ts | 검증 완료 |
| MP-004 | 0.1.6 | 방장 이탈 후 방 유지 및 권한 이전 | apps/game-server/src/room.ts | tests/integration/rooms.test.ts · tests/e2e/custom.ts · tests/e2e/release.ts | 검증 완료 |
| MP-005 | 0.1.6 | 프론트와 전용 서버의 주소 분리, 환경변수 전환 | apps/web/src/config.ts · apps/game-server/src/config.ts | tests/e2e/custom.ts · tests/integration/dedicated.test.ts | 검증 완료 |
| MP-006 | 0.1.6 | 프록시 뒤 HTTPS·WSS와 출처 허용 목록 | apps/game-server/src/server.ts · deploy/Caddyfile | tests/integration/dedicated.test.ts · tests/load/gateway.ts · tests/e2e/custom.ts | 검증 완료 |
| MP-007 | 0.1.6 | Vercel 정적 멀티플레이 웹과 독립 VM의 실환경 통합 | scripts/stage.ts · apps/web/src/deployment.ts · docs/DEPLOYMENT.md | tests/e2e/custom.ts · tests/e2e/stage.ts | 외부 설정 필요 |
| MP-008 | 0.1.6 | Linux ARM64 실기 검증 및 장애 자동 재시작 | deploy/crossline.service | systemd-analyze verify · TEST_PLAN.md | 외부 설정 필요 |
| MP-009 | 0.1.6 | 실제 친구들과 다른 회선에서 2대2·5대5 완주 | apps/game-server/src/server.ts · apps/web/src/play.ts | TEST_PLAN.md | 외부 설정 필요 |

## 판정 범위
- 0.1.9는 Vercel 정적 웹 배포와 로컬 연결만 검증했다. MP-007~009와 DB-001~006에는 실제 외부 환경이 더 필요하다.
- 0.1.8에서는 SEC-001·002, NET-023 및 MP-001~006에 로컬 서명과 세션 갱신 시험을 추가했다. 실제 공급자와 세션 철회 시험이 남아 SEC-002를 구현 중으로 유지한다.
- 0.1.7에서 기존 MP-001~006의 로컬 시험에 실제 Caddy, 별도 출처의 HTTPS·WSS, 배포 예시 보안 헤더, 설치된 전용 패키지를 추가했다. MP-007~009는 운영 VM, ARM64 및 실사용자 환경이 남아 있다. OPS-015 및 NET-013·015에는 구간 계측과 기준 프레임 재사용 검증을 추가했다. 같은 요구사항을 추가 집계하지 않는다.
- MP-001~006, ROOM-005·006·012, OPS-012·015의 0.1.6 검증은 로컬 가상 참가자와 두 Chromium 컨텍스트, 테스트 TLS 릴레이 및 Node 자식 프로세스에서 확인한 범위다. 방장 권한은 비공개 방의 준비·시작·팀 교환·감독·일시 정지·이탈 승계에 한정한다. 실서비스 인증과 Caddy 배포, 장기 운영을 포함하지 않는다.
- 0.1.5의 NET-016은 루프백에서 브라우저 정지와 게임 메시지 무응답을 구분하고, 정상 소켓 유지·입력 재개·재접속과 서버의 pong 누락 정리를 확인한 범위다. 실제 GPU와 외부 회선의 프레임 지연은 REV-004·013에 남겼다.
- 0.1.3의 ROOM-016/017은 다섯 맵과 날씨 네 가지를 표시하고 도심 노을을 저장·복원한 브라우저 시험과 전용 서버에서 건설 현장·비 입장 및 무효 맵 거부를 확인한 범위다.
- CAM-004는 낙하 후 화면 이동과 복귀, 중복 방지, 강도 0의 단위 시험이다. CAM-005는 연습판 주행 화면과 HUD 확인을 포함한다. 음향 품질은 별도다.
- VEH-011/014는 독점 탑승, 장애물, 하차 위치, 이탈, 동시 충돌 한 쌍의 피해 중복 방지와 10대 합성 주행을 검증했다. 차종별 조작감과 형상 정밀도는 평가 중이다.
- NET-018/019는 다시 적용한 입력의 위치 오차와 표시 연속성, 시간 보간 및 자세 변경의 수학 시험을 뜻한다. 실제 회선·저사양 GPU의 끊김은 REV-004와 QA-003에 남았다.
- CAM-007/008은 10종 조향 수학 및 연습판 의자 탑승·마우스·하차 확인이다. SET-008/009는 동일 축 변환과 숫자 입력 저장·복구를 확인했다. REV-002/003은 1인칭 모델과 발사 간격, 자동 복귀에 한한다.
- COM-002는 0.1.2 로컬 사격장의 우클릭 입력, 일반·저격 확대, 중앙 표적 가시성, 해제·교체·장전 복귀와 3D 모델 광선 검사 범위다. 실제 GPU 및 전체 맵 시험은 남아 있다.
- 검증 완료는 연결된 시험의 조건에 한한다. 예를 들어 WPN은 각 장비의 서버 소모·적중, HUD는 브라우저 캡처 및 화면 상태, DB는 격리 PostgreSQL에서의 동작을 뜻한다.
- MOD-001과 QA-018은 10개 가상 소켓·목표 5점·스카이 캠퍼스다. 50점 기본 경기와 실사용자 검증은 남는다.
- QA-002는 v1에서 30분을 측정했으나 v2에서의 재시험과 순간 지연 분석이 남아 구현 중으로 유지한다. NET-006은 20개 연결과 두 방 동시 동작만 의미한다.
- UI·차량·맵·음향 등 표현 품질은 실사용자 승인 전이다. 소스 작성 또는 단위 시험으로 제품의 최종 품질을 보증하지 않는다.

- 0.1.4의 MAP-001·018~022, REV-005~012는 로컬 실내 캠퍼스와 기재된 화면·물리 범위에 한한다. GFX-013은 현재 사용 에셋 목록, 저작권 고지와 빌드 해시 확인을 뜻한다. 모든 구역의 실제 플레이 가독성과 원격 하드웨어는 REV-013에 남겼다.
