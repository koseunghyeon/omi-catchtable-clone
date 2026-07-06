# 오미(OMI) 캐치테이블 클론 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline) 로 task 단위 실행. 단계는 `- [ ]` 체크박스로 추적.

**Goal:** 정답지(outputs/ 3종) + Claude Design(화면디자인요청/)을 기준으로 화면 S0~S7이 동작하는 다이닝 예약 웹앱을 풀스택으로 구현한다.

**Architecture:** `backend/`(FastAPI + SQLAlchemy + SQLite, JWT) REST API + 시드 데이터, `frontend/`(Vite + React + TS + Tailwind) SPA가 소비. 인증은 개발용 로그인(키 없이 동작) + 실제 Google OAuth 옵션(env). 지도는 카카오맵 키 있으면 SDK, 없으면 좌표 기반 정적+핀.

**Tech Stack:** FastAPI · SQLAlchemy 2.x · SQLite · PyJWT · httpx · pytest / React 19 · Vite · TypeScript · Tailwind v4 · React Router.

## Global Constraints (전 task 공통)

- **결제·예약금·캐치페이 필드/엔드포인트/UI 절대 금지.** 예약 확정은 결제 없이 S5→S6.
- 인증: **Google OAuth + 자체 JWT 단일.** 개발 로그인은 동일 JWT를 발급(실제 OAuth는 env 설정 시). 예약 관련 API/라우트는 **로그인 필수**(인증 가드, 복귀).
- 화면 **S0~S7**, 하단 탭바 **4탭(홈·검색·내예약·마이)**, 리뷰 **읽기 전용**.
- ID 추적: 화면 `S{0-7}` ↔ 요구사항 `REQ-*` ↔ 기능 `CT-*` (CLAUDE.md §3, 요구사항별_기능정의서.md §4).
- 표기: 한국어, ₩/원, `YYYY.MM.DD(요일)`, 평점 소수 1자리. 디자인 토큰은 CLAUDE.md §5.
- 검증 루프: 백엔드는 `pytest` 통과, 프론트는 dev 서버 + playwright로 화면정의서/디자인 대조.

---

## 파일 구조

```
backend/
  app/
    main.py          # FastAPI 앱, CORS, 라우터 include, startup 시드
    config.py        # 설정(env): SECRET_KEY, GOOGLE_CLIENT_ID, ALLOW_DEV_LOGIN
    db.py            # engine/session(SQLite), Base, get_db
    models.py        # User, Restaurant, Menu, Review, Slot, Reservation
    schemas.py       # Pydantic v2 스키마
    auth.py          # JWT 발급/검증, get_current_user, google 검증
    services.py      # 예약 가능 슬롯/예약 생성·변경·취소 도메인 로직(테스트 대상)
    routers/
      auth.py        # POST /auth/dev-login, /auth/google, GET /auth/me, PATCH /users/me
      restaurants.py # GET /restaurants, /restaurants/{id}, /restaurants/{id}/slots
      reservations.py# POST/GET/GET{id}/PATCH/DELETE /reservations  (인증 필수)
    seed.py          # 시드: 식당·메뉴·리뷰·슬롯(좌표 포함)
  tests/             # pytest: services, auth gate, reservation flow, endpoints
  requirements.txt
frontend/
  index.html, vite.config.ts, tsconfig.json, package.json
  src/
    main.tsx, App.tsx, router.tsx
    index.css                 # Tailwind v4 @theme 토큰
    lib/api.ts                # fetch 래퍼(JWT 헤더)
    lib/format.ts             # 날짜/통화/평점 포맷 (CT-common-07)
    auth/AuthContext.tsx      # JWT 저장/복귀, useAuth
    components/
      AppShell.tsx, BottomTabBar.tsx, TopNav.tsx
      RestaurantCard.tsx, MapView.tsx(kakao|static), Toast.tsx, States.tsx
    screens/
      S0Login.tsx S1Home.tsx S2Search.tsx S3Restaurant.tsx
      S4Reserve.tsx S5Confirm.tsx S6Done.tsx S7MyReservations.tsx Profile.tsx
  .env.example                # VITE_API_BASE, VITE_KAKAO_MAP_KEY, VITE_GOOGLE_CLIENT_ID
```

---

## 데이터 모델 (계약)

- **User**(id, email unique, name, phone nullable, picture nullable, created_at)
- **Restaurant**(id, name, category, region, address, lat, lng, rating float, review_count int, price_range str, business_hours str, intro text, images JSON[str], is_popular bool, is_recommended bool)
- **Menu**(id, restaurant_id FK, name, price int, description nullable, image nullable)
- **Review**(id, restaurant_id FK, author_name, rating float, content, visited_at date, images JSON[str])
- **Slot**(id, restaurant_id FK, date(YYYY-MM-DD), time(HH:MM), capacity_left int) — 휴무일은 슬롯 미생성
- **Reservation**(id, user_id FK, restaurant_id FK, date, time, party_size, name, phone, request nullable, seat_type nullable, status enum[confirmed|cancelled], reservation_no unique, created_at)

> 결제/예약금 관련 컬럼 없음.

## API 계약 (REQ/CT 매핑)

| 메서드 · 경로 | 인증 | 매핑 | 설명 |
|---|:--:|---|---|
| POST `/api/auth/dev-login` | - | CT-login-01/02 | {email,name}→JWT (개발용, ALLOW_DEV_LOGIN) |
| POST `/api/auth/google` | - | CT-login-01/02 | {credential}(id_token)→검증→JWT |
| GET `/api/auth/me` | ✅ | CT-common-03 | 현재 사용자 |
| PATCH `/api/users/me` | ✅ | REQ-S0-03 | 전화번호 등 보강 |
| GET `/api/restaurants` | - | CT-home-03/CT-search-* | query·category·region·price·sort 필터/정렬 |
| GET `/api/restaurants/{id}` | - | CT-rstr-01~05 | 상세(메뉴·리뷰·좌표 포함) |
| GET `/api/restaurants/{id}/slots?date=` | - | CT-resv-02/03 | 날짜별 예약 가능 시간·잔여 |
| POST `/api/reservations` | ✅ | CT-confirm-05 | 예약 생성→예약번호 (결제 없음) |
| GET `/api/reservations?when=upcoming\|past` | ✅ | CT-myresv-01 | 내 예약 목록 |
| GET `/api/reservations/{id}` | ✅ | CT-myresv-02 | 예약 상세 |
| PATCH `/api/reservations/{id}` | ✅ | CT-myresv-03 | 일시·인원 변경(S4 재사용) |
| DELETE `/api/reservations/{id}` | ✅ | CT-myresv-04 | 취소(status=cancelled) |

---

## 실행 단계 (Phase)

### Phase 1 — 백엔드 기반 + 도메인 로직(TDD)
- [ ] **1.1** `backend/` venv·requirements 설치, `db.py`/`config.py`/`models.py` 작성
- [ ] **1.2** `seed.py` — 식당 8~12개(서울 좌표), 메뉴·리뷰·슬롯(향후 2주) 시드
- [ ] **1.3 (TDD)** `services.py` 예약 가능 슬롯 조회: 실패 테스트→구현→통과
- [ ] **1.4 (TDD)** 예약 생성(잔여 차감·예약번호 채번)·변경·취소: 테스트→구현→통과
- [ ] **검증**: `pytest backend/tests/test_services.py` 통과

### Phase 2 — 백엔드 인증 + 라우터
- [ ] **2.1 (TDD)** `auth.py` JWT 발급/검증 + `get_current_user`: 테스트→구현
- [ ] **2.2** 라우터 `auth.py`(dev-login/google/me/users), `restaurants.py`, `reservations.py`
- [ ] **2.3 (TDD)** 인증 가드: 비로그인 예약 API → 401, 로그인 → 200
- [ ] **2.4** `main.py` 앱·CORS·startup 시드
- [ ] **검증**: `pytest backend/tests` 전체 통과 + `uvicorn` 기동 확인

### Phase 3 — 프론트 기반
- [ ] **3.1** Vite+React+TS 스캐폴드, Tailwind v4 설정(@tailwindcss/vite), 디자인 토큰 `@theme`
- [ ] **3.2** `lib/api.ts`, `lib/format.ts`, `auth/AuthContext.tsx`, `router.tsx`
- [ ] **3.3** `AppShell`/`BottomTabBar`/`TopNav` (반응형: 모바일 탭바·데스크톱 중앙)
- [ ] **검증**: dev 서버 기동, 빈 라우트 렌더

### Phase 4 — 화면 S0~S3 (탐색)
- [ ] **4.1** S0 로그인(Google 버튼+개발 로그인, 복귀)
- [ ] **4.2** S1 홈(검색바·카테고리 칩·추천/인기 리스트)
- [ ] **4.3** S2 검색(키워드·필터 3종·정렬·리스트/지도 토글)
- [ ] **4.4** S3 식당 상세(갤러리·메뉴·리뷰·지도·예약하기 게이트)
- [ ] **검증**: playwright로 각 화면 화면정의서/디자인 대조

### Phase 5 — 화면 S4~S7 (예약 플로우 + 관리)
- [ ] **5.1** S4 예약 일시·인원(인원·캘린더·시간슬롯, 인증 가드 후 진입)
- [ ] **5.2** S5 예약자 정보·확인(요약·이름/연락처·요청·약관→확정, 결제 없음)
- [ ] **5.3** S6 예약 완료(예약번호·요약·CTA, 직접 진입 차단)
- [ ] **5.4** S7 내 예약내역(다가오는/지난·상세·변경(S4 재사용)·취소) + 마이(최소)
- [ ] **검증**: playwright로 S3→게이트→S4→S5→S6→S7(변경·취소) 전체 플로우 통과

### Phase 6 — 통합 검증
- [ ] **6.1** 백엔드+프론트 동시 기동, 시드로 전체 동선 E2E(playwright)
- [ ] **6.2** 확정범위 위반 스캔(결제/예약금/타 로그인/5탭), ID 추적 점검(screen-spec-reviewer 위임 가능)

---

## Self-Review (스펙 대조)

- 화면 S0~S7 + 마이: Phase 4·5 전부 커버 ✓
- 예약 플로우 S3→게이트→S4→S5→S6, S7 조회·변경·취소: 1.4·2.3·5.x ✓
- 시드(식당·메뉴·리뷰·예약가능시간·좌표): 1.2 ✓
- 카카오맵 핀: MapView(3.x components, S2·S3) ✓
- 결제 없음: Global Constraints + 6.2 스캔 ✓
- 인증 가드/복귀: 2.1·2.3·4.1·5.1 ✓

> 본 계획은 아키텍처·계약·순서·검증을 정답지로 고정한다. UI 세부 코드는 실행 시 디자인 소스(`오미 예약앱.dc.html`)를 직접 보고 작성한다(픽셀 재현). 도메인/인증 로직은 TDD로 코드를 단계별 작성한다.
```
