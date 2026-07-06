---
name: adding-api-endpoint
description: Use when adding or changing a FastAPI endpoint, SQLAlchemy model, or auth/reservation logic in the OMI reservation app backend, and the change must trace to a requirement ID and be covered by tests before it is considered done.
---

# Adding an API Endpoint (FastAPI)

백엔드 엔드포인트/로직을 **TDD**로 추가하는 절차. 결제 관련은 절대 만들지 않는다.

## 절차

1. **요구사항 매핑** — `outputs/요구사항별_기능정의서.md`에서 이 변경의 `REQ-*` / `CT-*`와 **필수/선택 데이터**를 찾는다. 없으면 ID를 신설하고 문서에 한 줄 추가한 뒤 구현(가정 명시).

2. **가정 명시** — 검증 규칙·엣지(예: 잔여석 0, 휴무일, 중복 예약, 변경 가능 시점)를 먼저 적는다.

3. **RED** — 실패하는 테스트부터: `pytest` + FastAPI `TestClient`로 성공/실패/권한(인증 가드) 케이스 작성.

4. **문법 확인** — FastAPI/SQLAlchemy/Pydantic/JWT(python-jose) 등 API는 `mcp__context7__*`로 확인.

5. **GREEN** — 통과시키는 최소 구현. 모델은 `backend/`에 SQLite 기준 단순 스키마로. 보호 라우트는 JWT 의존성으로 가드.

6. **검증 루프** — `pytest` 전체 통과 확인. 결과를 근거로 보고.

## 도메인 규칙 (확정 범위)
- **결제·예약금·캐치페이 필드/엔드포인트 금지.** 예약 확정은 결제 없이 완료.
- 인증: Google OAuth → 자체 JWT. 예약 생성·조회·변경·취소 API는 **로그인 필수**.
- 예약: 생성(S5) / 조회 다가오는·지난(S7) / **변경=일시·인원 수정(S4 재사용)** / **취소=삭제 처리**.
- 좌표(lat·lng)는 시드 데이터.

## 흔한 실수
- 테스트 없이 먼저 구현 → RED부터 다시.
- 결제/예약금 흔적 추가 → 제거.
- 권한 케이스 테스트 누락 → 인증 가드 테스트 필수.
