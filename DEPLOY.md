# 배포 가이드 — 프론트 Vercel · 백엔드 Railway

> 코드는 로컬 git(브랜치 `main`)에 커밋돼 있습니다. **아직 원격에 push하지 않았습니다.**
> 아래 **로그인은 전부 본인 계정으로** 진행해야 합니다(브라우저 OAuth라 대행 불가): GitHub · Railway · Vercel.

준비된 설정 파일:
- `backend/railway.json` — 시작 명령 `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- `backend/.python-version` — `3.12`
- `frontend/vercel.json` — SPA 라우팅 rewrite
- 백엔드 CORS를 env로 구성 (`CORS_ORIGINS`, `CORS_ORIGIN_REGEX`)

---

## 0. GitHub에 올리기  〔로그인: GitHub〕
GitHub에서 **빈 저장소**를 하나 만든 뒤:
```bash
git remote add origin https://github.com/<사용자>/omi-reservation.git
git push -u origin main
```
> GitHub 없이 CLI로 바로 배포하려면 맨 아래 "CLI 대안" 참고.

## 1. 백엔드 먼저 — Railway  〔로그인: Railway〕
1. railway.app → **New Project → Deploy from GitHub repo** → 이 저장소 선택
2. 서비스 **Settings → Root Directory = `backend`** (모노레포이므로 필수)
   - Railpack이 `requirements.txt` + `railway.json`을 자동 인식
3. **Variables** 탭에 환경변수 추가:
   | 키 | 값 |
   |---|---|
   | `SECRET_KEY` | 길고 랜덤한 문자열(32자+) |
   | `CORS_ORIGIN_REGEX` | `https://.*\.vercel\.app` (Vercel 프로덕션+프리뷰 모두 허용 → 프론트 URL 몰라도 됨) |
   | `ALLOW_DEV_LOGIN` | `true`(데모) 또는 `false`(잠금) |
4. **Settings → Networking → Generate Domain** → `https://<이름>.up.railway.app` 확보
5. 확인: `https://<이름>.up.railway.app/api/health` → `{"status":"ok"}`

## 2. 프론트 — Vercel  〔로그인: Vercel〕
1. vercel.com → **Add New → Project** → 같은 GitHub 저장소 Import
2. **Root Directory = `frontend`** (Framework: Vite 자동 감지, `vercel.json`이 SPA 처리)
3. **Environment Variables**:
   | 키 | 값 |
   |---|---|
   | `VITE_API_BASE` | `https://<이름>.up.railway.app/api` |
4. **Deploy** → `https://<프로젝트>.vercel.app` 확보
5. 접속 → "Google로 계속하기"(개발 로그인) → 탐색·예약까지 동작 확인

## 3. (선택) CORS 좁히기
`CORS_ORIGIN_REGEX` 대신 정확한 도메인만 허용하려면 Railway에
`CORS_ORIGINS = https://<프로젝트>.vercel.app` 설정 후 재배포.

---

## 주의사항 / 확장
- **SQLite는 Railway에서 휘발성**입니다. 재배포·재시작 때마다 DB가 초기화(재시드)돼 사용자가 만든 예약은 사라집니다. 데모용으론 무방.
  - 영속화하려면: Railway **Volume**을 `/data`에 마운트하고 `DATABASE_URL=sqlite:////data/omi.db`, 또는 **Postgres** 추가 후 `DATABASE_URL=postgresql://...`(psycopg 드라이버 추가 필요). 원하시면 Postgres 전환을 도와드립니다.
- **개발 로그인 공개**: `ALLOW_DEV_LOGIN=true`면 누구나 게스트로 로그인됩니다(포트폴리오 데모엔 보통 OK). 잠그려면 `false` + Google OAuth 설정.
- **Google OAuth(선택)**: Google Cloud 콘솔에서 OAuth 클라이언트 생성 → 승인된 출처에 Vercel URL 추가 → `VITE_GOOGLE_CLIENT_ID`(Vercel) + `GOOGLE_CLIENT_ID`(Railway).
- **카카오맵(선택)**: `VITE_KAKAO_MAP_KEY`(Vercel) 설정 + 카카오 개발자 콘솔에 Vercel 도메인 등록. 없으면 좌표 기반 정적 핀으로 표시.

## CLI 대안 (GitHub 없이)
- 백엔드: `npm i -g @railway/cli` → `railway login` → `backend/`에서 `railway init` → `railway up`
- 프론트: `npm i -g vercel` → `vercel login` → `frontend/`에서 `vercel` (Root/env 지정)
- `railway login` / `vercel login` 은 브라우저를 여니 **본인이** 인증하면 됩니다.
