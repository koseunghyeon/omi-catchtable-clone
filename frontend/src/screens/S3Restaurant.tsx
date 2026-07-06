import { useEffect, useState, type CSSProperties } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import AppShell from '../components/AppShell'
import MapView from '../components/MapView'
import { ErrorState, Spinner } from '../components/States'
import { useToast } from '../components/Toast'
import { useViewport } from '../lib/useViewport'
import { api } from '../lib/api'
import { formatRating, formatWon } from '../lib/format'
import { C, GOLD, INK } from '../lib/ui'
import type { RestaurantDetail } from '../types'

const DIST = [[5, 72], [4, 18], [3, 6], [2, 2], [1, 2]]
const stars = (n: number) => '★★★★★'.slice(0, Math.round(n)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n))

export default function S3Restaurant() {
  const { id } = useParams()
  const nav = useNavigate()
  const { wide } = useViewport()
  const { show } = useToast()
  const [r, setR] = useState<RestaurantDetail | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [gi, setGi] = useState(0)

  function load() { setErr(null); api.restaurant(Number(id)).then(setR).catch((e) => setErr(e.message)) }
  useEffect(load, [id])

  if (err) return <div style={{ minHeight: '100dvh', background: '#FDFBF7' }}><ErrorState message={err} onRetry={load} /></div>
  if (!r) return <div style={{ minHeight: '100dvh', background: '#FDFBF7' }}><Spinner full /></div>

  const reserve = () => nav(`/reserve/${r.id}`)
  const call = () => show(`전화 연결: ${r.name}`)
  const bodyPad: CSSProperties = wide ? { padding: '22px 4px 0' } : { padding: '20px 20px 0' }
  const divider: CSSProperties = wide ? { height: 1, background: '#F1E9DD', margin: '24px 4px 0' } : { height: 9, background: '#F4ECE1', margin: '22px 0 0' }

  const info = (
    <>
      <div style={{ position: 'relative', cursor: 'pointer', overflow: 'hidden', height: wide ? 420 : 288, borderRadius: wide ? 18 : 0, backgroundImage: `url("${r.images[gi]}")`, backgroundSize: 'cover', backgroundPosition: 'center' }} onClick={() => setGi((gi + 1) % r.images.length)}>
        <div style={{ position: 'absolute', top: 14, left: 14, right: 14, display: 'flex', justifyContent: 'space-between' }}>
          {!wide ? <button onClick={(e) => { e.stopPropagation(); nav(-1) }} style={{ width: 38, height: 38, borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,.92)', cursor: 'pointer', fontSize: 22, color: INK }}>‹</button> : <span />}
          <button onClick={(e) => { e.stopPropagation(); show('링크가 복사되었어요') }} style={{ height: 34, padding: '0 14px', borderRadius: 999, border: 'none', background: 'rgba(255,255,255,.92)', cursor: 'pointer', font: `500 12px 'IBM Plex Sans KR'`, color: INK }}>공유</button>
        </div>
        <div style={{ position: 'absolute', bottom: 16, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 6 }}>
          {r.images.map((_, i) => <span key={i} style={{ width: i === gi ? 18 : 6, height: 6, borderRadius: 999, background: i === gi ? '#fff' : 'rgba(255,255,255,.6)', boxShadow: '0 1px 3px rgba(0,0,0,.3)' }} />)}
        </div>
      </div>

      <div style={bodyPad}>
        <div style={{ font: `600 12px 'IBM Plex Sans KR'`, color: C }}>{r.cuisine_label}</div>
        <h1 style={{ margin: '5px 0 0', font: `500 28px 'Gowun Batang',serif`, color: INK }}>{r.name}</h1>
        <div style={{ font: `400 13px 'IBM Plex Sans KR'`, color: '#80736A', marginTop: 7 }}><span style={{ color: GOLD }}>★ {formatRating(r.rating)}</span> ({r.review_count.toLocaleString('ko-KR')}) · {r.region} · {r.price_range}</div>
        <div style={{ marginTop: 13, display: 'flex', gap: 7, flexWrap: 'wrap' }}>
          {r.tags.map((t) => <span key={t} style={{ padding: '6px 12px', borderRadius: 999, background: '#F4ECE1', font: `500 12px 'IBM Plex Sans KR'`, color: '#7a6e63' }}>#{t}</span>)}
        </div>
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 9 }}>
          <Row label="영업" value={r.business_hours} />
          <Row label="주소" value={r.address} />
        </div>
      </div>

      <div style={divider} />
      <div style={bodyPad}>
        <h2 style={{ margin: '0 0 14px', font: `600 19px 'Gowun Batang',serif`, color: INK }}>대표 메뉴</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          {r.menus.map((m) => (
            <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 14 }}>
              <span style={{ font: `400 15px 'IBM Plex Sans KR'`, color: '#3f352c' }}>{m.name}</span>
              <span style={{ font: `500 14px 'Gowun Batang',serif`, color: INK, whiteSpace: 'nowrap' }}>{formatWon(m.price)}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={divider} />
      <div style={bodyPad}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, font: `600 19px 'Gowun Batang',serif`, color: INK }}>리뷰 {r.review_count.toLocaleString('ko-KR')}</h2>
          <span style={{ font: `400 11px 'IBM Plex Sans KR'`, color: '#A89C8E' }}>읽기 전용</span>
        </div>
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', margin: '16px 0 18px' }}>
          <div style={{ textAlign: 'center', flex: '0 0 auto' }}>
            <div style={{ font: `700 34px 'Gowun Batang',serif`, color: INK }}>{formatRating(r.rating)}</div>
            <div style={{ font: '500 13px', color: GOLD, letterSpacing: 1 }}>★★★★★</div>
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
            {DIST.map(([s, pct]) => (
              <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ font: `400 11px 'IBM Plex Sans KR'`, color: '#9a8d80', width: 26 }}>{s}점</span>
                <div style={{ flex: 1, height: 6, borderRadius: 999, background: '#F0E8DC' }}><div style={{ height: '100%', width: `${pct}%`, background: GOLD, borderRadius: 999 }} /></div>
              </div>
            ))}
          </div>
        </div>
        <div style={wide ? { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 } : { display: 'flex', flexDirection: 'column', gap: 12 }}>
          {r.reviews.map((rv) => (
            <div key={rv.id} style={{ padding: 14, border: '1px solid #F1E9DD', borderRadius: 13, background: '#fff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ font: `600 13px 'IBM Plex Sans KR'`, color: INK }}>{rv.author_name}</span>
                <span style={{ font: `400 11px 'IBM Plex Sans KR'`, color: '#A89C8E' }}>{rv.visited_at.slice(0, 7).replace('-', '.')}</span>
              </div>
              <div style={{ font: '500 12px', color: GOLD, letterSpacing: 1, margin: '5px 0 7px' }}>{stars(rv.rating)}</div>
              <div style={{ font: `400 13px 'IBM Plex Sans KR'`, color: '#5c5147', lineHeight: 1.6 }}>{rv.content}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={divider} />
      <div style={wide ? { padding: '22px 4px 0' } : { padding: '20px 20px 28px' }}>
        <h2 style={{ margin: '0 0 14px', font: `600 19px 'Gowun Batang',serif`, color: INK }}>위치</h2>
        <MapView points={[{ id: r.id, name: r.name, lat: r.lat, lng: r.lng }]} height={180} />
        <div style={{ font: `400 13px 'IBM Plex Sans KR'`, color: '#5c5147', marginTop: 11 }}>{r.address}</div>
        <a href={`https://map.kakao.com/link/to/${encodeURIComponent(r.name)},${r.lat},${r.lng}`} target="_blank" rel="noreferrer" style={{ marginTop: 11, display: 'block', textAlign: 'center', height: 44, lineHeight: '44px', borderRadius: 12, border: '1px solid #E7DDCF', background: '#fff', color: '#3f352c', font: `500 14px 'IBM Plex Sans KR'`, textDecoration: 'none' }}>카카오맵 길찾기</a>
      </div>
    </>
  )

  if (wide) {
    return (
      <AppShell tab={false}><section style={{ minHeight: '100%', background: '#FDFBF7' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', width: '100%', padding: '28px 32px 40px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 34, alignItems: 'start' }}>
            <div style={{ minWidth: 0 }}>{info}</div>
            <aside style={{ position: 'sticky', top: 24, alignSelf: 'start', background: '#fff', border: '1px solid #F0E8DC', borderRadius: 18, padding: 22, boxShadow: '0 16px 40px -26px rgba(80,50,30,.35)' }}>
              <div style={{ font: `500 22px 'Gowun Batang',serif`, color: INK }}>{r.name}</div>
              <div style={{ font: `400 13px 'IBM Plex Sans KR'`, color: '#80736A', marginTop: 6 }}><span style={{ color: GOLD }}>★ {formatRating(r.rating)}</span> ({r.review_count.toLocaleString('ko-KR')}) · {r.price_range}</div>
              <div style={{ height: 1, background: '#F1E9DD', margin: '18px 0' }} />
              <div style={{ font: `400 13px 'IBM Plex Sans KR'`, color: '#5c5147', lineHeight: 1.7 }}>{r.business_hours}</div>
              <button onClick={reserve} style={{ marginTop: 18, width: '100%', height: 54, borderRadius: 14, border: 'none', background: C, color: '#fff', cursor: 'pointer', font: `600 16px 'IBM Plex Sans KR'` }}>예약하기</button>
              <button onClick={call} style={{ marginTop: 10, width: '100%', height: 48, borderRadius: 13, border: '1px solid #E7DDCF', background: '#fff', color: '#3f352c', cursor: 'pointer', font: `500 14px 'IBM Plex Sans KR'` }}>전화 문의</button>
            </aside>
          </div>
        </div>
      </section></AppShell>
    )
  }

  return (
    <AppShell tab={false}><section style={{ minHeight: '100%', background: '#FDFBF7', display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1 }}>{info}<div style={{ height: 16 }} /></div>
      <div style={{ position: 'sticky', bottom: 0, display: 'flex', gap: 11, padding: '12px 16px', background: '#fff', borderTop: '1px solid #EFE7DC' }}>
        <button onClick={call} style={{ width: 84, flex: '0 0 auto', height: 52, borderRadius: 13, border: '1px solid #E7DDCF', background: '#fff', color: '#3f352c', cursor: 'pointer', font: `500 14px 'IBM Plex Sans KR'` }}>전화</button>
        <button onClick={reserve} style={{ flex: 1, height: 52, borderRadius: 13, border: 'none', background: C, color: '#fff', cursor: 'pointer', font: `600 16px 'IBM Plex Sans KR'` }}>예약하기</button>
      </div>
    </section></AppShell>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', gap: 10 }}>
      <span style={{ font: `500 13px 'IBM Plex Sans KR'`, color: '#9a8d80', width: 48, flex: '0 0 auto' }}>{label}</span>
      <span style={{ font: `400 13px 'IBM Plex Sans KR'`, color: '#3f352c' }}>{value}</span>
    </div>
  )
}
