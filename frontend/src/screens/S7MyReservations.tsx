import { useEffect, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import AppShell from '../components/AppShell'
import { EmptyState, ErrorState, Spinner } from '../components/States'
import { useToast } from '../components/Toast'
import { useViewport } from '../lib/useViewport'
import { api } from '../lib/api'
import { formatDate, formatTime } from '../lib/format'
import { C, INK, INK2 } from '../lib/ui'
import type { Reservation } from '../types'

export default function S7MyReservations() {
  const nav = useNavigate()
  const { wide } = useViewport()
  const { show } = useToast()
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming')
  const [items, setItems] = useState<Reservation[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<number | null>(null)
  const [cancelTarget, setCancelTarget] = useState<Reservation | null>(null)

  function load() { setErr(null); setItems(null); setExpanded(null); api.myReservations(tab).then(setItems).catch((e) => setErr(e.message)) }
  useEffect(load, [tab])

  async function doCancel() {
    if (!cancelTarget) return
    try { await api.cancelReservation(cancelTarget.id); show('예약이 취소되었어요'); setCancelTarget(null); load() }
    catch (e) { show(e instanceof Error ? e.message : '취소 실패') }
  }

  const pageWrapNarrow: CSSProperties = wide ? { maxWidth: 820, margin: '0 auto', width: '100%', padding: '0 24px' } : {}

  return (
    <AppShell tab>
      <section style={{ minHeight: '100%', background: '#FDFBF7' }}>
        <header style={{ position: 'sticky', top: 0, zIndex: 5, background: '#FDFBF7' }}>
          <div style={pageWrapNarrow}>
            <div style={{ padding: '16px 16px 12px', font: `600 22px 'Gowun Batang',serif`, color: INK }}>내 예약</div>
            <div style={{ display: 'flex', borderBottom: '1px solid #F1E9DD' }}>
              {(['upcoming', 'past'] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: '12px 0', textAlign: 'center', background: 'none', border: 'none', borderBottom: `2px solid ${tab === t ? C : 'transparent'}`, cursor: 'pointer', font: `${tab === t ? 600 : 400} 14px 'IBM Plex Sans KR'`, color: tab === t ? INK : INK2 }}>{t === 'upcoming' ? '다가오는' : '지난'}</button>
              ))}
            </div>
          </div>
        </header>

        <div style={pageWrapNarrow}>
          <div style={{ padding: '16px 16px 28px' }}>
            {err ? <ErrorState message={err} onRetry={load} /> : !items ? <Spinner /> : items.length === 0 ? (
              <EmptyState title="예약 내역이 없어요" hint="마음에 드는 식당을 찾아 첫 예약을 시작해 보세요" />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
                {items.map((r) => {
                  const open = expanded === r.id
                  const canManage = tab === 'upcoming' && r.status === 'confirmed'
                  const statusLabel = r.status === 'cancelled' ? '취소됨' : tab === 'past' ? '방문 완료' : '예약 확정'
                  const statusGreen = r.status === 'confirmed' && tab === 'upcoming'
                  return (
                    <div key={r.id} style={{ border: '1px solid #F0E8DC', borderRadius: 15, overflow: 'hidden', background: '#fff' }}>
                      <div onClick={() => setExpanded(open ? null : r.id)} style={{ display: 'flex', gap: 13, padding: 15, cursor: 'pointer', alignItems: 'center' }}>
                        <div style={{ width: 58, height: 58, borderRadius: 12, flex: '0 0 auto', backgroundImage: `url("${r.restaurant.images[0]}")`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ font: `600 15px 'IBM Plex Sans KR'`, color: INK }}>{r.restaurant.name}</span>
                            <span style={{ padding: '3px 9px', borderRadius: 999, font: `600 11px 'IBM Plex Sans KR'`, background: statusGreen ? '#F1F6F0' : '#F4ECE1', color: statusGreen ? '#2E7D5B' : '#9a8d80' }}>{statusLabel}</span>
                          </div>
                          <div style={{ font: `400 12px 'IBM Plex Sans KR'`, color: '#80736A', marginTop: 5 }}>{formatDate(r.date)} · {formatTime(r.time)} · {r.party_size}명</div>
                        </div>
                        <div style={{ color: '#C9BCAD', fontSize: 18 }}>{open ? '⌃' : '›'}</div>
                      </div>
                      {open && (
                        <div style={{ padding: '0 15px 15px' }}>
                          <div style={{ borderTop: '1px solid #F4ECE1', paddingTop: 13, display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <DRow label="좌석" value={r.seat_type ?? `홀 · ${r.party_size}인`} />
                            <DRow label="예약번호" value={r.reservation_no} />
                          </div>
                          {canManage && (
                            <div style={{ display: 'flex', gap: 9, marginTop: 14 }}>
                              <button onClick={() => nav(`/reserve/${r.restaurant_id}?edit=${r.id}`)} style={{ flex: 1, height: 44, borderRadius: 11, border: '1px solid #E7DDCF', background: '#fff', color: '#3f352c', cursor: 'pointer', font: `500 14px 'IBM Plex Sans KR'` }}>변경</button>
                              <button onClick={() => setCancelTarget(r)} style={{ flex: 1, height: 44, borderRadius: 11, border: '1px solid #EAD2CC', background: '#fff', color: C, cursor: 'pointer', font: `500 14px 'IBM Plex Sans KR'` }}>취소</button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {cancelTarget && (
        <div onClick={() => setCancelTarget(null)} style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(33,23,17,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 380, background: '#fff', borderRadius: 18, padding: 24, textAlign: 'center', animation: 'omi-fade .2s ease' }}>
            <div style={{ font: `600 17px 'Gowun Batang',serif`, color: INK }}>예약을 취소할까요?</div>
            <div style={{ font: `400 13px 'IBM Plex Sans KR'`, color: '#80736A', marginTop: 9, lineHeight: 1.6 }}>취소 후에는 되돌릴 수 없으며<br />취소 정책이 적용될 수 있어요.</div>
            <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
              <button onClick={() => setCancelTarget(null)} style={{ flex: 1, height: 48, borderRadius: 12, border: '1px solid #E7DDCF', background: '#fff', color: '#3f352c', cursor: 'pointer', font: `600 14px 'IBM Plex Sans KR'` }}>닫기</button>
              <button onClick={doCancel} style={{ flex: 1, height: 48, borderRadius: 12, border: 'none', background: C, color: '#fff', cursor: 'pointer', font: `600 14px 'IBM Plex Sans KR'` }}>예약 취소</button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  )
}

function DRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', gap: 14 }}>
      <span style={{ font: `500 12px 'IBM Plex Sans KR'`, color: '#9a8d80', width: 54 }}>{label}</span>
      <span style={{ font: `400 13px 'IBM Plex Sans KR'`, color: '#3f352c' }}>{value}</span>
    </div>
  )
}
