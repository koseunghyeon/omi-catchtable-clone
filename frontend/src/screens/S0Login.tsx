import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useViewport } from '../lib/useViewport'
import { api } from '../lib/api'
import { useToast } from '../components/Toast'
import { C, INK } from '../lib/ui'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const HERO = 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&h=1400&q=72'
const BANNER = 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=700&h=460&q=72'

declare global {
  interface Window { google?: any }
}

// S0 로그인 — 비인증 전용. 데스크톱: 좌 히어로 + 우 패널 / 모바일: 단일 컬럼.
export default function S0Login() {
  const { wide } = useViewport()
  const { user, login } = useAuth()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const { show } = useToast()
  const [busy, setBusy] = useState(false)
  const redirect = decodeURIComponent(params.get('redirect') || '/')

  useEffect(() => { if (user) nav(redirect, { replace: true }) }, [user])

  function finish(token: string, u: Parameters<typeof login>[1]) {
    login(token, u)
    nav(redirect, { replace: true })
  }
  async function devLogin() {
    setBusy(true)
    try {
      const { access_token, user } = await api.devLogin('guest@omi.dev', '김미식')
      finish(access_token, user)
    } catch (e) { show(e instanceof Error ? e.message : '로그인 실패') } finally { setBusy(false) }
  }

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true
    s.onload = () => {
      window.google?.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (r: { credential: string }) => {
          try { const { access_token, user } = await api.googleLogin(r.credential); finish(access_token, user) }
          catch (e) { show(e instanceof Error ? e.message : 'Google 로그인 실패') }
        },
      })
      window.google?.accounts.id.renderButton(document.getElementById('gbtn'), { theme: 'outline', size: 'large', width: 320, text: 'continue_with' })
    }
    document.head.appendChild(s)
  }, [])

  const googleBtn = (
    <button onClick={devLogin} disabled={busy} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 11, height: 56, borderRadius: 14, border: '1px solid #E7DDD0', background: '#fff', cursor: 'pointer', font: `600 15px 'IBM Plex Sans KR'`, color: INK, boxShadow: '0 3px 12px -5px rgba(0,0,0,.16)', width: '100%' }}>
      <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'conic-gradient(#EA4335 0 25%,#FBBC05 25% 50%,#34A853 50% 75%,#4285F4 75%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#fff' }} />
      </span>
      Google로 계속하기
    </button>
  )

  if (wide) {
    return (
      <div style={{ height: '100dvh', display: 'flex', background: '#FDFBF7' }}>
        <div style={{ flex: 1, position: 'relative', backgroundImage: `url("${HERO}")`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(160deg,rgba(40,20,10,.34),rgba(40,20,10,.66))' }} />
          <div style={{ position: 'relative', padding: 56, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', color: '#fff' }}>
            <div style={{ font: `700 12px 'IBM Plex Sans KR'`, letterSpacing: '.34em', color: '#F4D9C9' }}>O·M·I</div>
            <div style={{ font: `400 64px 'Gowun Batang',serif`, marginTop: 10, letterSpacing: '.05em' }}>오미</div>
            <div style={{ font: `400 19px 'Gowun Batang',serif`, marginTop: 18, lineHeight: 1.6, maxWidth: 420 }}>예약 한 번으로<br />오늘의 미식이 완성돼요</div>
          </div>
        </div>
        <div style={{ width: 480, flex: '0 0 auto', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 64px', background: '#FDFBF7' }}>
          <div style={{ font: `400 13px 'IBM Plex Sans KR'`, color: '#9a8d80' }}>다섯 가지 맛, 한 번의 예약</div>
          <h1 style={{ margin: '10px 0 0', font: `500 30px 'Gowun Batang',serif`, color: INK }}>오미에 오신 걸 환영해요</h1>
          <div style={{ font: `400 14px 'IBM Plex Sans KR'`, color: '#80736A', marginTop: 12, lineHeight: 1.7 }}>Google 계정으로 간편하게 시작하고<br />좋아하는 식당을 예약해 보세요.</div>
          <div style={{ marginTop: 34 }}>{GOOGLE_CLIENT_ID && <div id="gbtn" style={{ marginBottom: 12 }} />}{googleBtn}</div>
          <div style={{ marginTop: 14, font: `400 12px 'IBM Plex Sans KR'`, color: '#9a8d80', textAlign: 'center' }}>{GOOGLE_CLIENT_ID ? '' : '키 미설정 — 개발용 로그인으로 동작합니다'}</div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: 'linear-gradient(180deg,#FBF3E8 0%,#FDFBF7 55%)', padding: '0 24px' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 30, padding: '44px 0' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ font: `700 12px 'IBM Plex Sans KR'`, letterSpacing: '.34em', color: C }}>O·M·I</div>
          <div style={{ font: `400 48px 'Gowun Batang',serif`, color: INK, marginTop: 8, letterSpacing: '.05em' }}>오미</div>
          <div style={{ font: `400 13px 'IBM Plex Sans KR'`, color: '#80736A', marginTop: 8 }}>다섯 가지 맛, 한 번의 예약</div>
        </div>
        <div style={{ width: '100%', height: 228, borderRadius: 20, overflow: 'hidden', position: 'relative', boxShadow: '0 16px 38px -16px rgba(120,70,40,.4)', backgroundImage: `url("${BANNER}")`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: 22, background: 'linear-gradient(180deg,transparent 38%,rgba(40,20,10,.62))' }}>
            <div style={{ font: `600 19px 'Gowun Batang',serif`, color: '#fff', lineHeight: 1.45 }}>예약 한 번으로<br />오늘의 미식이 완성돼요</div>
          </div>
        </div>
      </div>
      <div style={{ paddingBottom: 40, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ textAlign: 'center', font: `400 12px 'IBM Plex Sans KR'`, color: '#9a8d80' }}>간편하게 시작하기</div>
        {GOOGLE_CLIENT_ID && <div id="gbtn" style={{ display: 'flex', justifyContent: 'center' }} />}
        {googleBtn}
        <div style={{ textAlign: 'center', font: `400 11px 'IBM Plex Sans KR'`, color: '#9a8d80' }}>{GOOGLE_CLIENT_ID ? '' : '키 미설정 — 개발용 로그인으로 동작합니다'}</div>
      </div>
    </div>
  )
}
