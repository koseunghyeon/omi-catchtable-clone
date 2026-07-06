---
name: implementing-screen
description: Use when building or reworking one of the OMI reservation app screens (S0 로그인 ~ S7 내 예약내역) or its components in the React frontend, and you need the screen to match the source-of-truth docs and design before it is considered done.
---

# Implementing a Screen (S0~S7)

화면 하나를 정답지에 맞춰 구현하는 절차. **단순함·외과적 수정** 원칙을 지키고, 끝에 **검증 루프**로 닫는다.

## 절차

1. **정답지 3종 대조 (읽기 먼저)**
   - `outputs/화면정의서.md` → 해당 화면의 화면설명·버튼정의·푸터 코드(요구사항 ID) 확인.
   - `outputs/요구사항별_기능정의서.md` → 그 화면의 `REQ-S{n}-*` / `CT-*` 기능 목록과 필수/선택 데이터 확인.
   - `화면디자인요청/project/오미 예약앱.dc.html` → `data-screen-label="S? ..."` 섹션 소스를 **직접 읽어** 레이아웃·색·간격·폰트 파악. (렌더 금지)

2. **가정 명시** — 디자인/스펙 공백(예: 빈 상태 문구, 슬롯 규칙)은 가정으로 적고 진행.

3. **문법 확인** — 쓰는 라이브러리 API는 `mcp__context7__*`로 확인 후 사용.

4. **구현**
   - 컴포넌트는 `frontend/`에. Tailwind 토큰은 `CLAUDE.md` §5 디자인 시스템 사용.
   - 모바일 우선 + 데스크톱 중앙 컨테이너. 4탭 하단바·인증 가드 등 공통은 재사용.
   - 순수 로직(가드·포맷·상태 전이)은 **TDD**(실패 테스트 먼저).

5. **검증 루프 (필수, 통과해야 완료)**
   - 로직 테스트 통과 확인.
   - dev 서버 실행 → `mcp__playwright__*`로 화면을 열어 **버튼정의 항목이 실제 동작**하는지, 디자인과 일치하는지 대조.
   - 깊은 검증이 필요하면 `screen-spec-reviewer` 에이전트에 위임.

6. **보고** — 변경 파일, 매핑한 S/REQ/CT ID, 검증 결과(통과·미흡)를 한국어로.

## 확정 범위 (위반 시 다시)
결제·예약금 UI 없음 · Google 단일 로그인 · 4탭 · 리뷰 읽기 전용. 위반하면 해당 부분 제거 후 재구현.

## 흔한 실수
- 디자인을 기억으로 추정 → 반드시 `.dc.html` 소스 확인.
- 화면정의서의 버튼 동작·전이 누락 → 버튼정의 표를 체크리스트로 사용.
- 정답지에 없는 기능 추가(스코프 크리프) → 제거.
