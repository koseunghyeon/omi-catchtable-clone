import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import AppShell from '../components/AppShell'
import { formatDate, formatTime } from '../lib/format'
import { C, INK } from '../lib/ui'
import type { Reservation } from '../types'

// S6 예약 완료 — 예약번호·요약·CTA. 직접 진입 차단.
export default function S6Done() {
  const loc = useLocation()
  const nav = useNavigate()
  const reservation = (loc.state as { reservation?: Reservation } | null)?.reservation
  if (!reservation) return <Navigate to="/my" replace />

  const rows: [string, string][] = [
    ['식당', reservation.restaurant.name],
    ['일시', `${formatDate(reservation.date)} ${formatTime(reservation.time)}`],
    ['인원', `${reservation.party_size}명`],
  ]

  return (
    <AppShell tab={false}>
      <section style={{ minHeight: '100%', background: 'linear-gradient(180deg,#FBF3E8 0%,#FDFBF7 50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 24px' }}>
        <div style={{ width: '100%', maxWidth: 460, flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 18, padding: '40px 0' }}>
            <div style={{ width: 78, height: 78, borderRadius: '50%', background: C, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 38, boxShadow: '0 12px 30px -10px rgba(192,73,47,.55)', animation: 'omi-fade .4s ease' }}>✓</div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ font: `500 24px 'Gowun Batang',serif`, color: INK }}>예약이 확정되었어요</div>
              <div style={{ font: `400 13px 'IBM Plex Sans KR'`, color: '#80736A', marginTop: 8 }}>예약번호 <span style={{ fontWeight: 600, color: C }}>{reservation.reservation_no}</span></div>
            </div>
            <div style={{ width: '100%', background: '#fff', border: '1px solid #F0E3D0', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 11, boxShadow: '0 8px 24px -16px rgba(80,50,30,.3)' }}>
              {rows.map(([k, v]) => (
                <div key={k} style={{ display: 'flex', gap: 14 }}><span style={{ font: `500 13px 'IBM Plex Sans KR'`, color: '#9a8d80', width: 44, flex: '0 0 auto' }}>{k}</span><span style={{ font: `500 14px 'IBM Plex Sans KR'`, color: INK }}>{v}</span></div>
              ))}
            </div>
          </div>
          <div style={{ paddingBottom: 36, display: 'flex', flexDirection: 'column', gap: 11 }}>
            <button onClick={() => nav('/my', { replace: true })} style={{ width: '100%', height: 54, borderRadius: 14, border: 'none', background: C, color: '#fff', cursor: 'pointer', font: `600 16px 'IBM Plex Sans KR'` }}>내 예약 보기</button>
            <button onClick={() => nav('/', { replace: true })} style={{ width: '100%', height: 54, borderRadius: 14, border: '1px solid #E7DDCF', background: '#fff', color: '#3f352c', cursor: 'pointer', font: `600 16px 'IBM Plex Sans KR'` }}>홈으로</button>
          </div>
        </div>
      </section>
    </AppShell>
  )
}
