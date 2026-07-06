import { useState, type CSSProperties } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import AppShell from '../components/AppShell'
import { useAuth } from '../auth/AuthContext'
import { useToast } from '../components/Toast'
import { useViewport } from '../lib/useViewport'
import { api } from '../lib/api'
import { formatDate, formatTime } from '../lib/format'
import { C, INK } from '../lib/ui'
import type { RestaurantDetail } from '../types'

interface Draft { restaurant: RestaurantDetail; date: string; time: string; party: number }

export default function S5Confirm() {
  const nav = useNavigate()
  const loc = useLocation()
  const { wide } = useViewport()
  const { user, refresh } = useAuth()
  const { show } = useToast()
  const draft = loc.state as Draft | null

  const [name, setName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [request, setRequest] = useState('')
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!draft) return <Navigate to="/" replace />

  const phoneValid = /^01\d{8,9}$/.test(phone.replace(/\D/g, ''))
  const phoneErr = phone.length > 0 && !phoneValid
  const canConfirm = !!(name.trim() && phoneValid && agree && !busy)
  const formWrap: CSSProperties = wide ? { maxWidth: 560, margin: '0 auto', width: '100%' } : {}

  async function submit() {
    if (!draft || !canConfirm) return
    setBusy(true)
    try {
      if (user && !user.phone && phone) await api.updateMe({ phone }).then(refresh).catch(() => {})
      const reservation = await api.createReservation({
        restaurant_id: draft.restaurant.id, date: draft.date, time: draft.time,
        party_size: draft.party, name, phone, request: request || undefined,
        seat_type: `홀 · ${draft.party}인`,
      })
      nav('/done', { replace: true, state: { reservation } })
    } catch (e) { show(e instanceof Error ? e.message : '예약에 실패했어요') } finally { setBusy(false) }
  }

  const inputStyle: CSSProperties = { width: '100%', height: 50, padding: '0 14px', borderRadius: 12, border: '1px solid #E7DDCF', background: '#fff', outline: 'none', font: `400 14px 'IBM Plex Sans KR'`, color: INK }
  const label: CSSProperties = { display: 'block', font: `600 13px 'IBM Plex Sans KR'`, color: '#3f352c', marginBottom: 8 }

  return (
    <AppShell tab={false}>
      <section style={{ minHeight: '100%', background: '#FDFBF7', display: 'flex', flexDirection: 'column' }}>
        <header style={{ position: 'sticky', top: 0, zIndex: 5, display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', background: '#FDFBF7', borderBottom: '1px solid #F1E9DD' }}>
          <button onClick={() => nav(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 26, color: INK, lineHeight: 1 }}>‹</button>
          <div style={{ font: `600 16px 'IBM Plex Sans KR'`, color: INK }}>예약자 정보</div>
        </header>

        <div style={{ flex: 1, padding: '20px 20px 24px' }}>
          <div style={formWrap}>
            <div style={{ background: '#FBF3E8', border: '1px solid #F0E3D0', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 9 }}>
              {[['식당', draft.restaurant.name], ['일시', `${formatDate(draft.date)} ${formatTime(draft.time)}`], ['인원', `${draft.party}명`]].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', gap: 14 }}><span style={{ font: `500 13px 'IBM Plex Sans KR'`, color: '#9a8d80', width: 44, flex: '0 0 auto' }}>{k}</span><span style={{ font: `500 14px 'IBM Plex Sans KR'`, color: INK }}>{v}</span></div>
              ))}
            </div>

            <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <label style={label}>예약자 이름</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="이름" style={inputStyle} />
              </div>
              <div>
                <label style={label}>연락처 <span style={{ color: C }}>*</span></label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="010-0000-0000" inputMode="tel" style={inputStyle} />
                {phoneErr && <div style={{ font: `400 11px 'IBM Plex Sans KR'`, color: C, marginTop: 6 }}>올바른 휴대폰 번호를 입력해 주세요</div>}
                <div style={{ font: `400 11px 'IBM Plex Sans KR'`, color: '#A89C8E', marginTop: 6 }}>Google 계정에 없는 연락처를 입력받습니다.</div>
              </div>
              <div>
                <label style={label}>요청사항 <span style={{ color: '#A89C8E', fontWeight: 400 }}>(선택)</span></label>
                <textarea value={request} onChange={(e) => setRequest(e.target.value)} placeholder="매장에 전달할 내용을 적어주세요" style={{ ...inputStyle, height: 84, padding: '12px 14px', resize: 'none' }} />
              </div>
              <div onClick={() => setAgree((a) => !a)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, border: '1px solid #F0E3D0', borderRadius: 12, background: '#FBF3E8', cursor: 'pointer' }}>
                <div style={{ width: 24, height: 24, borderRadius: 7, flex: '0 0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${agree ? C : '#D8CCBD'}`, background: agree ? C : '#fff', color: '#fff', fontSize: 13 }}>{agree ? '✓' : ''}</div>
                <span style={{ font: `500 13px 'IBM Plex Sans KR'`, color: '#3f352c' }}>예약 약관 및 노쇼 정책에 동의합니다 <span style={{ color: C }}>(필수)</span></span>
              </div>
              <div style={{ font: `400 11px 'IBM Plex Sans KR'`, color: '#A89C8E' }}>* 결제·예약금 없이 확정됩니다.</div>
            </div>
          </div>
        </div>

        <div style={wide ? { flex: '0 0 auto', padding: '8px 16px 28px' } : { position: 'sticky', bottom: 0, padding: '12px 16px', background: '#fff', borderTop: '1px solid #EFE7DC' }}>
          <div style={formWrap}>
            <button onClick={submit} disabled={!canConfirm} style={{ width: '100%', height: 54, borderRadius: 14, border: 'none', cursor: canConfirm ? 'pointer' : 'default', background: canConfirm ? C : '#E5DACB', color: canConfirm ? '#fff' : '#B6A998', font: `600 16px 'IBM Plex Sans KR'` }}>예약 확정</button>
          </div>
        </div>
      </section>
    </AppShell>
  )
}
