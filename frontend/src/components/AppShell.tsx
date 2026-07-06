import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useViewport } from '../lib/useViewport'
import { C, BG, INK, LINE2 } from '../lib/ui'

// 디자인 반응형 셸: wide(≥900) → 상단 네비, 모바일 → 하단 탭(tab 화면만).
const NAV = [
  { key: 'home', label: '홈', to: '/' },
  { key: 'search', label: '검색', to: '/search' },
  { key: 'reservations', label: '내 예약', to: '/my' },
]
const TABS = [
  { key: 'home', label: '홈', to: '/' },
  { key: 'search', label: '검색', to: '/search' },
  { key: 'reservations', label: '내 예약', to: '/my' },
  { key: 'profile', label: '마이', to: '/profile' },
]

function activeKey(path: string): string {
  if (path === '/') return 'home'
  if (path.startsWith('/search')) return 'search'
  if (path.startsWith('/my')) return 'reservations'
  if (path.startsWith('/profile')) return 'profile'
  return 'home'
}

export default function AppShell({ children, tab = false }: { children: ReactNode; tab?: boolean }) {
  const { wide } = useViewport()
  const { user } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const active = activeKey(loc.pathname)

  return (
    <div style={{ height: '100dvh', display: 'flex', flexDirection: 'column', background: BG, overflow: 'hidden' }}>
      {wide && (
        <header style={{ flex: '0 0 auto', height: 70, background: 'rgba(253,251,247,.92)', backdropFilter: 'blur(12px)', borderBottom: '1px solid #ECE2D4', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 30 }}>
          <div style={{ width: '100%', maxWidth: 1200, padding: '0 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <button onClick={() => nav('/')} style={{ display: 'flex', alignItems: 'baseline', gap: 9, background: 'none', border: 'none', cursor: 'pointer' }}>
              <span style={{ font: `400 26px 'Gowun Batang',serif`, color: INK, letterSpacing: '.04em' }}>오미</span>
              <span style={{ font: `700 10px 'IBM Plex Sans KR'`, letterSpacing: '.3em', color: C }}>O·M·I</span>
            </button>
            <nav style={{ display: 'flex', gap: 6 }}>
              {NAV.map((n) => (
                <button key={n.key} onClick={() => nav(n.to)} style={{ padding: '9px 16px', borderRadius: 10, border: 'none', background: active === n.key ? '#F6ECDF' : 'transparent', cursor: 'pointer', font: `${active === n.key ? 600 : 400} 14px 'IBM Plex Sans KR'`, color: active === n.key ? C : '#5c5147' }}>{n.label}</button>
              ))}
            </nav>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <button onClick={() => nav('/search')} aria-label="검색" style={{ width: 40, height: 40, borderRadius: '50%', border: '1px solid #ECE2D4', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="17" height="17" viewBox="0 0 16 16"><circle cx="7" cy="7" r="5" fill="none" stroke={C} strokeWidth="1.6" /><line x1="11" y1="11" x2="15" y2="15" stroke={C} strokeWidth="1.6" strokeLinecap="round" /></svg>
              </button>
              {user ? (
                <button onClick={() => nav('/profile')} style={{ display: 'flex', alignItems: 'center', gap: 9, background: 'none', border: 'none', cursor: 'pointer' }}>
                  <span style={{ font: `500 13px 'IBM Plex Sans KR'`, color: '#3f352c' }}>{user.name}</span>
                  <span style={{ width: 36, height: 36, borderRadius: '50%', background: C, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', font: `600 14px 'IBM Plex Sans KR'` }}>{user.name?.[0] ?? '오'}</span>
                </button>
              ) : (
                <button onClick={() => nav('/login')} style={{ padding: '9px 18px', borderRadius: 11, border: 'none', background: C, color: '#fff', cursor: 'pointer', font: `600 13px 'IBM Plex Sans KR'` }}>로그인</button>
              )}
            </div>
          </div>
        </header>
      )}

      <main style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', position: 'relative' }}>{children}</main>

      {!wide && tab && (
        <nav style={{ flex: '0 0 auto', display: 'flex', background: '#fff', borderTop: `1px solid ${LINE2}` }}>
          {TABS.map((t) => {
            const on = active === t.key
            return (
              <button key={t.key} onClick={() => nav(t.to)} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, padding: '9px 0', background: 'none', border: 'none', cursor: 'pointer', font: `${on ? 600 : 400} 11px 'IBM Plex Sans KR'`, color: on ? C : '#A89C8E' }}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: on ? C : 'transparent' }} />
                {t.label}
              </button>
            )
          })}
        </nav>
      )}
    </div>
  )
}
