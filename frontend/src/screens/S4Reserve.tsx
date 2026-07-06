import { useEffect, useState, type CSSProperties } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import AppShell from '../components/AppShell'
import { Spinner } from '../components/States'
import { useToast } from '../components/Toast'
import { useViewport } from '../lib/useViewport'
import { api } from '../lib/api'
import { formatDate, formatTime, todayISO } from '../lib/format'
import { C, INK } from '../lib/ui'
import type { RestaurantDetail, Slot } from '../types'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

export default function S4Reserve() {
  const { restaurantId } = useParams()
  const rid = Number(restaurantId)
  const nav = useNavigate()
  const { wide } = useViewport()
  const [params] = useSearchParams()
  const editId = params.get('edit') ? Number(params.get('edit')) : null
  const { show } = useToast()

  const [restaurant, setRestaurant] = useState<RestaurantDetail | null>(null)
  const [party, setParty] = useState(2)
  const now = new Date()
  const [cal, setCal] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [date, setDate] = useState('')
  const [slots, setSlots] = useState<Slot[] | null>(null)
  const [time, setTime] = useState('')

  useEffect(() => { api.restaurant(rid).then(setRestaurant).catch(() => {}) }, [rid])
  useEffect(() => {
    if (!date) return
    setSlots(null); setTime('')
    api.slots(rid, date).then((r) => setSlots(r.slots)).catch(() => {})
  }, [date, rid])

  const today = todayISO()
  const minIdx = now.getFullYear() * 12 + now.getMonth()
  const curIdx = cal.y * 12 + cal.m
  const canPrev = curIdx > minIdx
  const canNextM = curIdx < minIdx + 2

  function buildCells() {
    const first = new Date(cal.y, cal.m, 1).getDay()
    const dim = new Date(cal.y, cal.m + 1, 0).getDate()
    const cells: { key: string; label: string; ds?: string; disabled?: boolean; sun?: boolean }[] = []
    for (let i = 0; i < first; i++) cells.push({ key: 'e' + i, label: '' })
    for (let d = 1; d <= dim; d++) {
      const dt = new Date(cal.y, cal.m, d)
      const ds = `${cal.y}-${String(cal.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      const disabled = ds < today || dt.getDay() === 1 // 과거 또는 월요일 휴무
      cells.push({ key: ds, label: String(d), ds, disabled, sun: dt.getDay() === 0 })
    }
    return cells
  }

  async function onNext() {
    if (!date || !time) return
    if (editId) {
      try { await api.changeReservation(editId, { date, time, party_size: party }); show('예약이 변경되었어요'); nav('/my', { replace: true }) }
      catch (e) { show(e instanceof Error ? e.message : '변경 실패') }
    } else {
      nav(`/reserve/${rid}/confirm`, { state: { restaurant, date, time, party } })
    }
  }

  const formWrap: CSSProperties = wide ? { maxWidth: 560, margin: '0 auto', width: '100%' } : {}
  const canNext = !!(date && time)

  return (
    <AppShell tab={false}>
      <section style={{ minHeight: '100%', background: '#FDFBF7', display: 'flex', flexDirection: 'column' }}>
        <header style={{ position: 'sticky', top: 0, zIndex: 5, display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', background: '#FDFBF7', borderBottom: '1px solid #F1E9DD' }}>
          <button onClick={() => nav(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 26, color: INK, lineHeight: 1 }}>‹</button>
          <div><div style={{ font: `600 16px 'IBM Plex Sans KR'`, color: INK }}>{editId ? '예약 변경' : '예약'}</div><div style={{ font: `400 12px 'IBM Plex Sans KR'`, color: '#9a8d80' }}>{restaurant?.name ?? ''}</div></div>
        </header>

        {!restaurant ? <Spinner /> : (
          <div style={{ flex: 1, padding: '22px 20px 24px' }}>
            <div style={formWrap}>
              <h3 style={{ margin: '0 0 12px', font: `600 15px 'IBM Plex Sans KR'`, color: INK }}>인원</h3>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 4px' }}>
                <span style={{ font: `400 14px 'IBM Plex Sans KR'`, color: '#5c5147' }}>예약 인원을 선택하세요</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                  <button onClick={() => setParty((p) => Math.max(2, p - 1))} style={{ width: 38, height: 38, borderRadius: '50%', border: '1px solid #E0D5C5', background: '#fff', cursor: 'pointer', fontSize: 20, color: C }}>−</button>
                  <span style={{ font: `600 19px 'Gowun Batang',serif`, color: INK, minWidth: 42, textAlign: 'center' }}>{party}명</span>
                  <button onClick={() => setParty((p) => Math.min(10, p + 1))} style={{ width: 38, height: 38, borderRadius: '50%', border: '1px solid #E0D5C5', background: '#fff', cursor: 'pointer', fontSize: 20, color: C }}>+</button>
                </div>
              </div>

              <h3 style={{ margin: '26px 0 14px', font: `600 15px 'IBM Plex Sans KR'`, color: INK }}>날짜</h3>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <button disabled={!canPrev} onClick={() => setCal((c) => ({ ...c, m: c.m - 1 < 0 ? 11 : c.m - 1, y: c.m - 1 < 0 ? c.y - 1 : c.y }))} style={{ background: 'none', border: 'none', cursor: canPrev ? 'pointer' : 'default', fontSize: 22, color: canPrev ? '#9a8d80' : '#E0D5C5', padding: '0 8px' }}>‹</button>
                <span style={{ font: `600 16px 'Gowun Batang',serif`, color: INK }}>{cal.y}년 {cal.m + 1}월</span>
                <button disabled={!canNextM} onClick={() => setCal((c) => ({ ...c, m: c.m + 1 > 11 ? 0 : c.m + 1, y: c.m + 1 > 11 ? c.y + 1 : c.y }))} style={{ background: 'none', border: 'none', cursor: canNextM ? 'pointer' : 'default', fontSize: 22, color: canNextM ? '#9a8d80' : '#E0D5C5', padding: '0 8px' }}>›</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 4, marginBottom: 6 }}>
                {WEEKDAYS.map((w) => <div key={w} style={{ textAlign: 'center', font: `500 11px 'IBM Plex Sans KR'`, color: '#A89C8E', padding: '4px 0' }}>{w}</div>)}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 4 }}>
                {buildCells().map((c) => {
                  if (!c.ds) return <div key={c.key} style={{ height: 42 }} />
                  const selected = date === c.ds
                  const isMon = new Date(c.ds).getDay() === 1
                  const bg = selected ? C : c.disabled ? 'transparent' : '#fff'
                  const color = selected ? '#fff' : c.disabled ? '#D2C7B9' : c.sun ? C : INK
                  return (
                    <button key={c.key} disabled={c.disabled} onClick={() => setDate(c.ds!)} style={{ height: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 11, cursor: c.disabled ? 'default' : 'pointer', font: `${selected ? 600 : 400} 14px 'IBM Plex Sans KR'`, border: 'none', background: bg, color, textDecoration: isMon ? 'line-through' : 'none' }}>{c.label}</button>
                  )
                })}
              </div>
              <div style={{ font: `400 11px 'IBM Plex Sans KR'`, color: '#A89C8E', marginTop: 10 }}>· 매주 월요일은 휴무입니다.</div>

              {date && (
                <div>
                  <h3 style={{ margin: '26px 0 14px', font: `600 15px 'IBM Plex Sans KR'`, color: INK }}>시간</h3>
                  {!slots ? <Spinner /> : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 9 }}>
                      {slots.map((s) => {
                        const closed = s.capacity_left === 0
                        const lack = !closed && s.capacity_left < party
                        const dis = closed || lack
                        const sel = time === s.time
                        return (
                          <button key={s.time} disabled={dis} onClick={() => setTime(s.time)} style={{ padding: '12px 0', textAlign: 'center', borderRadius: 11, cursor: dis ? 'default' : 'pointer', border: `1px solid ${sel ? C : dis ? '#EFE7DC' : '#E7DDCF'}`, background: sel ? C : dis ? '#F6F0E7' : '#fff', color: sel ? '#fff' : dis ? '#C3B6A8' : INK, font: `${sel ? 600 : 400} 14px 'IBM Plex Sans KR'`, textDecoration: closed ? 'line-through' : 'none' }}>{closed ? `${formatTime(s.time)} 마감` : formatTime(s.time)}</button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        <div style={wide ? { flex: '0 0 auto', padding: '8px 16px 28px' } : { position: 'sticky', bottom: 0, padding: '12px 16px', background: '#fff', borderTop: '1px solid #EFE7DC' }}>
          <div style={formWrap}>
            <div style={{ font: `400 12px 'IBM Plex Sans KR'`, color: '#80736A', textAlign: 'center', marginBottom: 9 }}>{date ? formatDate(date) : '날짜'} · {time ? formatTime(time) : '시간'} · {party}명</div>
            <button onClick={onNext} disabled={!canNext} style={{ width: '100%', height: 54, borderRadius: 14, border: 'none', cursor: canNext ? 'pointer' : 'default', background: canNext ? C : '#E5DACB', color: canNext ? '#fff' : '#B6A998', font: `600 16px 'IBM Plex Sans KR'` }}>{editId ? '변경 확정' : '다음'}</button>
          </div>
        </div>
      </section>
    </AppShell>
  )
}
