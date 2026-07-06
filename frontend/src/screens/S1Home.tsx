import { useEffect, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import AppShell from '../components/AppShell'
import { ErrorState, Spinner } from '../components/States'
import { useAuth } from '../auth/AuthContext'
import { useViewport } from '../lib/useViewport'
import { api } from '../lib/api'
import { formatRating } from '../lib/format'
import { C, GOLD, INK } from '../lib/ui'
import type { HomeResponse, RestaurantListItem } from '../types'

const CATEGORIES = ['전체', '한식', '일식', '양식', '중식', '오마카세', '다이닝']
const GROUPS = ['한식', '일식', '양식', '중식', '다이닝']

export default function S1Home() {
  const nav = useNavigate()
  const { wide } = useViewport()
  const { user } = useAuth()
  const [data, setData] = useState<HomeResponse | null>(null)
  const [err, setErr] = useState<string | null>(null)

  function load() { setErr(null); api.home().then(setData).catch((e) => setErr(e.message)) }
  useEffect(load, [])

  function onCategory(c: string) {
    if (c === '전체') nav('/search')
    else if (GROUPS.includes(c)) nav(`/search?category=${encodeURIComponent(c)}`)
    else nav(`/search?q=${encodeURIComponent(c)}`)
  }

  const pageWrap: CSSProperties = wide ? { maxWidth: 1200, margin: '0 auto', width: '100%', padding: '0 32px' } : {}
  const chip = (active: boolean): CSSProperties => ({ padding: '8px 15px', borderRadius: 999, border: `1px solid ${active ? C : '#E7DDCF'}`, background: active ? C : '#fff', color: active ? '#fff' : '#5c5147', cursor: 'pointer', whiteSpace: 'nowrap', font: `400 13px 'IBM Plex Sans KR'`, flex: '0 0 auto' })

  return (
    <AppShell tab>
      <section style={{ minHeight: '100%', background: '#FDFBF7' }}>
        {/* 헤더 */}
        <header style={{ position: 'sticky', top: 0, zIndex: 5, background: 'rgba(253,251,247,.94)', backdropFilter: 'blur(10px)', padding: wide ? '18px 0 16px' : '14px 18px 12px', borderBottom: '1px solid #F1E9DD' }}>
          <div style={pageWrap}>
            {!wide && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <button style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', font: `600 16px 'IBM Plex Sans KR'`, color: INK, cursor: 'pointer' }}>서울 한남동 <span style={{ color: C }}>▾</span></button>
                <div style={{ width: 34, height: 34, borderRadius: '50%', background: C, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', font: `600 13px 'IBM Plex Sans KR'` }}>{user?.name?.[0] ?? '오'}</div>
              </div>
            )}
            <button onClick={() => nav('/search')} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 9, height: wide ? 52 : 46, padding: '0 16px', borderRadius: 13, border: '1px solid #ECE2D4', background: '#fff', cursor: 'pointer', font: `400 14px 'IBM Plex Sans KR'`, color: '#9a8d80', textAlign: 'left', maxWidth: wide ? 520 : undefined, marginTop: wide ? 0 : 13 }}>
              <svg width="16" height="16" viewBox="0 0 16 16" style={{ flex: '0 0 auto' }}><circle cx="7" cy="7" r="5" fill="none" stroke={C} strokeWidth="1.6" /><line x1="11" y1="11" x2="15" y2="15" stroke={C} strokeWidth="1.6" strokeLinecap="round" /></svg>
              맛집·지역을 검색해 보세요
            </button>
          </div>
        </header>

        {err ? <ErrorState message={err} onRetry={load} /> : !data ? <Spinner /> : (
          <div style={pageWrap}>
            {/* 카테고리 */}
            <div style={wide ? { display: 'flex', flexWrap: 'wrap', gap: 8, padding: '18px 0 8px' } : { display: 'flex', gap: 8, overflowX: 'auto', padding: '14px 18px 16px' }}>
              {CATEGORIES.map((c) => <button key={c} onClick={() => onCategory(c)} style={chip(false)}>{c}</button>)}
            </div>

            {/* 지금 예약 가능 */}
            <div style={{ padding: wide ? '18px 0 4px' : '4px 18px 4px', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <h2 style={{ margin: 0, font: `600 21px 'Gowun Batang',serif`, color: INK }}>지금 예약 가능</h2>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, font: `500 12px 'IBM Plex Sans KR'`, color: '#2E7D5B' }}><span style={{ width: 6, height: 6, borderRadius: '50%', background: '#2E7D5B' }} />실시간</span>
            </div>
            <div style={wide ? { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20, padding: '14px 0 8px' } : { display: 'flex', gap: 14, overflowX: 'auto', padding: '12px 18px 20px' }}>
              {data.recommended.map((r) => <AvailCard key={r.id} r={r} wide={wide} onTap={() => nav(`/restaurant/${r.id}`)} />)}
            </div>

            {/* 인기 급상승 */}
            <div style={{ padding: wide ? '18px 0 4px' : '4px 18px 4px' }}><h2 style={{ margin: 0, font: `600 21px 'Gowun Batang',serif`, color: INK }}>인기 급상승</h2></div>
            <div style={wide ? { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 28px', padding: '10px 0 0' } : { display: 'flex', flexDirection: 'column' }}>
              {data.popular.map((r, i) => (
                <div key={r.id} onClick={() => nav(`/restaurant/${r.id}`)} style={{ display: 'flex', gap: 13, padding: wide ? '14px 0' : '13px 18px', cursor: 'pointer', borderBottom: '1px solid #F4ECE1', alignItems: 'center' }}>
                  <div style={{ font: `700 19px 'Gowun Batang',serif`, color: C, width: 18, textAlign: 'center' }}>{i + 1}</div>
                  <div style={{ width: 62, height: 62, borderRadius: 13, flex: '0 0 auto', backgroundImage: `url("${r.images[0]}")`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ font: `600 15px 'IBM Plex Sans KR'`, color: INK }}>{r.name}</div>
                    <Meta r={r} />
                  </div>
                  <div style={{ color: '#C9BCAD', fontSize: 20 }}>›</div>
                </div>
              ))}
            </div>
            <div style={{ height: 28 }} />
          </div>
        )}
      </section>
    </AppShell>
  )
}

function AvailCard({ r, wide, onTap }: { r: RestaurantListItem; wide: boolean; onTap: () => void }) {
  return (
    <div onClick={onTap} style={{ cursor: 'pointer', flex: wide ? undefined : '0 0 230px' }}>
      <div style={{ width: '100%', height: wide ? 176 : 150, borderRadius: 15, overflow: 'hidden', position: 'relative', backgroundImage: `url("${r.images[0]}")`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
        <span style={{ position: 'absolute', top: 10, left: 10, font: `600 10px 'IBM Plex Sans KR'`, color: '#fff', background: C, padding: '3px 8px', borderRadius: 999 }}>예약 가능</span>
      </div>
      <div style={{ marginTop: 10 }}>
        <div style={{ font: `600 15px 'IBM Plex Sans KR'`, color: INK }}>{r.name}</div>
        <Meta r={r} />
      </div>
    </div>
  )
}

function Meta({ r }: { r: RestaurantListItem }) {
  return (
    <>
      <div style={{ font: `400 12px 'IBM Plex Sans KR'`, color: '#80736A', marginTop: 3 }}>
        <span style={{ color: GOLD }}>★</span> {formatRating(r.rating)} ({r.review_count.toLocaleString('ko-KR')}) · {r.cuisine_label}
      </div>
      <div style={{ font: `400 12px 'IBM Plex Sans KR'`, color: '#9a8d80', marginTop: 1 }}>{r.region} · {r.price_range}</div>
    </>
  )
}
