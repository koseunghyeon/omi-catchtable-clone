import { type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import AppShell from '../components/AppShell'
import { useAuth } from '../auth/AuthContext'
import { useToast } from '../components/Toast'
import { useViewport } from '../lib/useViewport'
import { C, INK } from '../lib/ui'

export default function Profile() {
  const { user, logout } = useAuth()
  const { wide } = useViewport()
  const { show } = useToast()
  const nav = useNavigate()
  const pageWrapNarrow: CSSProperties = wide ? { maxWidth: 820, margin: '0 auto', width: '100%', padding: '0 24px' } : {}

  const item = (danger = false): CSSProperties => ({
    display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 20px',
    background: 'none', border: 'none', borderBottom: danger ? 'none' : '1px solid #F4ECE1', cursor: 'pointer',
    font: `400 15px 'IBM Plex Sans KR'`, color: danger ? C : '#3f352c', width: '100%', textAlign: 'left',
  })

  return (
    <AppShell tab>
      <section style={{ minHeight: '100%', background: '#FDFBF7' }}>
        <div style={pageWrapNarrow}>
          <div style={{ padding: '16px 18px 12px', font: `600 22px 'Gowun Batang',serif`, color: INK }}>마이</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '8px 20px 22px' }}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: C, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', font: `600 22px 'Gowun Batang',serif` }}>{user?.name?.[0] ?? '오'}</div>
            <div>
              <div style={{ font: `600 17px 'IBM Plex Sans KR'`, color: INK }}>{user?.name}</div>
              <div style={{ font: `400 12px 'IBM Plex Sans KR'`, color: '#9a8d80', marginTop: 3 }}>{user?.email}</div>
            </div>
          </div>
          <div style={{ height: 9, background: '#F4ECE1' }} />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <button onClick={() => nav('/my')} style={item()}>내 예약 내역 <span style={{ color: '#C9BCAD' }}>›</span></button>
            <button onClick={() => show('알림 설정은 준비 중이에요')} style={item()}>알림 설정 <span style={{ color: '#C9BCAD' }}>›</span></button>
            <button onClick={() => show('고객센터는 준비 중이에요')} style={item()}>고객센터 <span style={{ color: '#C9BCAD' }}>›</span></button>
            <button onClick={() => { logout(); nav('/', { replace: true }) }} style={item(true)}>로그아웃 <span style={{ color: '#E0BFB7' }}>›</span></button>
          </div>
        </div>
      </section>
    </AppShell>
  )
}
