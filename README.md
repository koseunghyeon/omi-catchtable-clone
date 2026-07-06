# 오미(OMI) — 다이닝 예약 웹앱 (학습용 클론)

**캐치테이블(CatchTable)을 벤치마크**한 다이닝 예약 웹앱. 브랜드명은 **오미(OMI)**.
탐색 → 식당 상세 → 예약 → 내 예약 관리까지의 예약 동선을 **반응형 웹**으로 구현했습니다.

> ⚠️ **학습 목적의 클론**입니다. 캐치테이블 및 관련 상표와 무관하며, **실제 결제·예약금 기능은 없습니다.**

- **반응형**: 데스크톱(상단 네비 + 다단 레이아웃) ↔ 모바일(단일 컬럼 + 하단 탭바), 기준 `뷰포트 900px`
- **화면 S0~S7**: 로그인 · 홈 · 검색 · 식당 상세 · 예약 일시·인원 · 예약자 정보 · 예약 완료 · 내 예약내역
- **인증**: Google OAuth → 자체 JWT (키 없이 쓰는 개발 로그인 포함)
- **지도**: 카카오맵 핀 (키 없으면 좌표 기반 정적 핀 폴백)

## 기술 스택

| 영역 | 스택 |
|---|---|
| 프론트엔드 | TypeScript · React · Vite · Tailwind CSS v4 · React Router |
| 백엔드 | FastAPI · SQLAlchemy · SQLite · PyJWT |
| 배포 | Vercel(프론트) · Railway(백엔드) — [DEPLOY.md](DEPLOY.md) |

## 빠른 시작

```bash
# 1) 백엔드 (:8000) — 시작 시 SQLite 시드 자동 생성
cd backend
python3 -m venv .venv && ./.venv/bin/pip install -r requirements.txt
./.venv/bin/uvicorn app.main:app --reload --port 8000
./.venv/bin/pytest          # 테스트 13개

# 2) 프론트엔드 (:5173) — /api 는 :8000 으로 프록시
cd frontend
npm install
npm run dev
```

브라우저에서 http://localhost:5173 → **"Google로 계속하기"(개발 로그인)** → 식당 선택 → 예약 → 내 예약(변경·취소). 창 너비를 900px 위아래로 바꾸면 데스크톱 ↔ 모바일 레이아웃이 전환됩니다.

### 환경변수 (모두 선택 — 없어도 전체 동작)
| 위치 | 키 | 용도 |
|---|---|---|
| frontend | `VITE_API_BASE` | 백엔드 베이스 URL(배포 시) |
| frontend | `VITE_KAKAO_MAP_KEY` | 실제 카카오맵 |
| frontend | `VITE_GOOGLE_CLIENT_ID` | 실제 Google 로그인 |
| backend | `SECRET_KEY` | JWT 서명키(**프로덕션 필수 지정**) |
| backend | `CORS_ORIGINS` / `CORS_ORIGIN_REGEX` | 허용 오리진 |
| backend | `GOOGLE_CLIENT_ID`, `ALLOW_DEV_LOGIN` | Google 검증 / 개발 로그인 on·off |

## 화면 ↔ 코드

| 화면 | 프론트 | 주요 API |
|---|---|---|
| S0 로그인 | `screens/S0Login.tsx` | `POST /api/auth/dev-login` · `/auth/google` |
| S1 홈 | `screens/S1Home.tsx` | `GET /api/home` |
| S2 검색 | `screens/S2Search.tsx` | `GET /api/restaurants` |
| S3 식당 상세 | `screens/S3Restaurant.tsx` | `GET /api/restaurants/{id}` |
| S4 예약 일시·인원 | `screens/S4Reserve.tsx` | `GET /api/restaurants/{id}/slots` |
| S5 예약자 정보 | `screens/S5Confirm.tsx` | `POST /api/reservations` |
| S6 예약 완료 | `screens/S6Done.tsx` | — |
| S7 내 예약내역 | `screens/S7MyReservations.tsx` | `GET/PATCH/DELETE /api/reservations` |

## 프로젝트 구조

```
frontend/          React + TS + Vite + Tailwind (화면 S0~S7)
backend/           FastAPI + SQLAlchemy + SQLite (API·시드·인증)
outputs/           기획 문서 3종 — IA · 화면정의서 · 요구사항별 기능정의서
화면디자인요청/     Claude Design 핸드오프(오미 예약앱.dc.html) — 시각 정답지
화면분석/           원본 캐치테이블 화면 캡쳐 (UX 참고)
docs/              요구사항정의서 · 구현 계획
.claude/           프로젝트 규약(agents·skills), CLAUDE.md
DEPLOY.md          Vercel + Railway 배포 가이드
```

## 확정 범위 (제외)

결제·예약금·캐치페이 **없음** · 로그인은 **Google 단일** · 하단 탭바 **4탭(홈·검색·내예약·마이)** · 리뷰 **읽기 전용** · 웨이팅/찜/내주변/소식·방송 제외.

---
학습용 개인 프로젝트입니다. 이슈·제안 환영합니다.
