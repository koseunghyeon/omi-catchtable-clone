import { useEffect, useState, type CSSProperties } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import AppShell from '../components/AppShell'
import MapView from '../components/MapView'
import { EmptyState, ErrorState, Spinner } from '../components/States'
import { useViewport } from '../lib/useViewport'
import { api } from '../lib/api'
import { formatRating } from '../lib/format'
import { C, GOLD, INK, INK2 } from '../lib/ui'
import type { RestaurantListItem } from '../types'

const CUISINES = ['한식', '일식', '양식', '중식', '다이닝']
const REGIONS = ['한남동', '청담동', '성수동', '연남동', '광화문']
const PRICES = ['₩₩', '₩₩₩', '₩₩₩₩']
const SORTS = [['추천순', 'recommended'], ['평점순', 'rating'], ['거리순', 'distance']] as const

export default function S2Search() {
  const nav = useNavigate()
  const { wide } = useViewport()
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') || '')
  const [cuisine, setCuisine] = useState<string[]>(params.get('category') ? [params.get('category')!] : [])
  const [region, setRegion] = useState<string[]>([])
  const [price, setPrice] = useState<string[]>([])
  const [sort, setSort] = useState('recommended')
  const [view, setView] = useState<'list' | 'map'>('list')
  const [filterOpen, setFilterOpen] = useState(false)
  const [items, setItems] = useState<RestaurantListItem[] | null>(null)
  const [err, setErr] = useState<string | null>(null)

  function load() {
    setErr(null); setItems(null)
    api.restaurants({ q: query, category: cuisine, region, price, sort }).then(setItems).catch((e) => setErr(e.message))
  }
  useEffect(load, [query, cuisine, region, price, sort])

  const pageWrap: CSSProperties = wide ? { maxWidth: 1200, margin: '0 auto', width: '100%', padding: '0 32px' } : {}
  const chip = (active: boolean): CSSProperties => ({ padding: '8px 15px', borderRadius: 999, border: `1px solid ${active ? C : '#E7DDCF'}`, background: active ? C : '#fff', color: active ? '#fff' : '#5c5147', cursor: 'pointer', whiteSpace: 'nowrap', font: `${active ? 600 : 400} 13px 'IBM Plex Sans KR'`, flex: '0 0 auto' })
  const filterCount = cuisine.length + region.length + price.length
  const points = (items || []).map((r) => ({ id: r.id, name: r.name, lat: r.lat, lng: r.lng }))

  return (
    <AppShell tab>
      <section style={{ minHeight: '100%', background: '#FDFBF7' }}>
        <header style={{ position: 'sticky', top: 0, zIndex: 5, background: '#FDFBF7' }}>
          <div style={pageWrap}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '12px 16px 4px' }}>
              {!wide && <button onClick={() => nav(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 26, color: INK, lineHeight: 1, padding: '0 2px' }}>‹</button>}
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, height: 46, padding: '0 14px', borderRadius: 12, border: '1px solid #ECE2D4', background: '#fff', maxWidth: wide ? 560 : undefined }}>
                <svg width="16" height="16" viewBox="0 0 16 16" style={{ flex: '0 0 auto' }}><circle cx="7" cy="7" r="5" fill="none" stroke={C} strokeWidth="1.6" /><line x1="11" y1="11" x2="15" y2="15" stroke={C} strokeWidth="1.6" strokeLinecap="round" /></svg>
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="식당·지역·메뉴 검색" style={{ flex: 1, border: 'none', outline: 'none', background: 'none', font: `400 14px 'IBM Plex Sans KR'`, color: INK }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '8px 16px 10px' }}>
              <button onClick={() => setFilterOpen(true)} style={chip(filterCount > 0)}>{filterCount ? `필터 ${filterCount}` : '필터'} ▾</button>
              <button onClick={() => { setCuisine([]); setRegion([]); setPrice([]); setQuery('') }} style={{ padding: '8px 14px', borderRadius: 999, border: '1px solid #E7DDCF', background: '#fff', color: '#9a8d80', cursor: 'pointer', whiteSpace: 'nowrap', font: `400 13px 'IBM Plex Sans KR'`, flex: '0 0 auto' }}>초기화</button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 16px 10px', borderBottom: '1px solid #F1E9DD' }}>
              <div style={{ display: 'flex', gap: 4 }}>
                {SORTS.map(([label, v]) => <button key={v} onClick={() => setSort(v)} style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: sort === v ? '#F4E9DA' : 'transparent', cursor: 'pointer', font: `${sort === v ? 600 : 400} 12px 'IBM Plex Sans KR'`, color: sort === v ? C : INK2 }}>{label}</button>)}
              </div>
              <div style={{ display: 'flex', border: '1px solid #ECE2D4', borderRadius: 9, overflow: 'hidden' }}>
                <button onClick={() => setView('list')} style={{ padding: '7px 14px', border: 'none', cursor: 'pointer', background: view === 'list' ? C : '#fff', color: view === 'list' ? '#fff' : INK2, font: `600 12px 'IBM Plex Sans KR'` }}>목록</button>
                <button onClick={() => setView('map')} style={{ padding: '7px 14px', border: 'none', cursor: 'pointer', background: view === 'map' ? C : '#fff', color: view === 'map' ? '#fff' : INK2, font: `600 12px 'IBM Plex Sans KR'` }}>지도</button>
              </div>
            </div>
          </div>
        </header>

        <div style={pageWrap}>
          {err ? <ErrorState message={err} onRetry={load} /> : !items ? <Spinner /> : (
            <div style={{ paddingBottom: 24 }}>
              <div style={{ padding: '13px 16px 4px', font: `400 12px 'IBM Plex Sans KR'`, color: '#80736A' }}>검색 결과 {items.length}곳</div>
              {items.length === 0 ? (
                <EmptyState title="검색 결과가 없어요" hint="다른 키워드로 검색하거나 필터를 조정해 보세요" />
              ) : view === 'map' ? (
                <div style={{ margin: wide ? '14px 0' : '14px 16px' }}><MapView points={points} height={wide ? 460 : 380} /></div>
              ) : (
                <div style={wide ? { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: '8px 0' } : { display: 'flex', flexDirection: 'column' }}>
                  {items.map((r) => (
                    <div key={r.id} onClick={() => nav(`/restaurant/${r.id}`)} style={wide ? { display: 'flex', gap: 13, padding: 14, cursor: 'pointer', border: '1px solid #F0E8DC', borderRadius: 14, background: '#fff' } : { display: 'flex', gap: 13, padding: '14px 16px', cursor: 'pointer', borderBottom: '1px solid #F4ECE1' }}>
                      <div style={{ width: 84, height: 84, borderRadius: 13, flex: '0 0 auto', backgroundImage: `url("${r.images[0]}")`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ font: `600 16px 'IBM Plex Sans KR'`, color: INK }}>{r.name}</div>
                        <div style={{ font: `400 12px 'IBM Plex Sans KR'`, color: '#80736A', marginTop: 4 }}><span style={{ color: GOLD }}>★</span> {formatRating(r.rating)} ({r.review_count.toLocaleString('ko-KR')}) · {r.cuisine_label}</div>
                        <div style={{ font: `400 12px 'IBM Plex Sans KR'`, color: '#9a8d80', marginTop: 2 }}>{r.region} · {r.price_range}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {filterOpen && (
        <FilterSheet
          wide={wide}
          init={{ cuisine, region, price }}
          onClose={() => setFilterOpen(false)}
          onApply={(d) => { setCuisine(d.cuisine); setRegion(d.region); setPrice(d.price); setFilterOpen(false) }}
        />
      )}
    </AppShell>
  )
}

function FilterSheet({ wide, init, onClose, onApply }: {
  wide: boolean
  init: { cuisine: string[]; region: string[]; price: string[] }
  onClose: () => void
  onApply: (d: { cuisine: string[]; region: string[]; price: string[] }) => void
}) {
  const [cuisine, setCuisine] = useState(init.cuisine)
  const [region, setRegion] = useState(init.region)
  const [price, setPrice] = useState(init.price)
  const toggle = (arr: string[], set: (v: string[]) => void, v: string) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
  const chip = (active: boolean): CSSProperties => ({ padding: '8px 15px', borderRadius: 999, border: `1px solid ${active ? C : '#E7DDCF'}`, background: active ? C : '#fff', color: active ? '#fff' : '#5c5147', cursor: 'pointer', font: `${active ? 600 : 400} 13px 'IBM Plex Sans KR'` })
  const Group = ({ title, opts, sel, set }: { title: string; opts: string[]; sel: string[]; set: (v: string[]) => void }) => (
    <div>
      <div style={{ font: `600 14px 'IBM Plex Sans KR'`, color: '#3f352c', marginBottom: 11 }}>{title}</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{opts.map((o) => <button key={o} onClick={() => toggle(sel, set, o)} style={chip(sel.includes(o))}>{o}</button>)}</div>
    </div>
  )
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 85, background: 'rgba(33,23,17,.4)', display: 'flex', alignItems: wide ? 'center' : 'flex-end', justifyContent: 'center' }}>
      <div onClick={(e) => e.stopPropagation()} style={wide
        ? { width: 440, maxWidth: '92%', background: '#FDFBF7', borderRadius: 20, padding: 24, animation: 'omi-fade .24s ease' }
        : { width: '100%', maxWidth: 480, background: '#FDFBF7', borderRadius: '22px 22px 0 0', padding: '18px 20px 24px', animation: 'omi-up .28s cubic-bezier(.2,.8,.2,1)' }}>
        {!wide && <div style={{ width: 38, height: 4, borderRadius: 999, background: '#E0D5C5', margin: '0 auto 16px' }} />}
        <div style={{ font: `600 18px 'Gowun Batang',serif`, color: INK, marginBottom: 18 }}>필터</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Group title="음식 종류" opts={CUISINES} sel={cuisine} set={setCuisine} />
          <Group title="지역" opts={REGIONS} sel={region} set={setRegion} />
          <Group title="가격대" opts={PRICES} sel={price} set={setPrice} />
        </div>
        <div style={{ display: 'flex', gap: 11, marginTop: 26 }}>
          <button onClick={() => { setCuisine([]); setRegion([]); setPrice([]) }} style={{ width: 108, flex: '0 0 auto', height: 52, borderRadius: 13, border: '1px solid #E7DDCF', background: '#fff', color: '#3f352c', cursor: 'pointer', font: `600 15px 'IBM Plex Sans KR'` }}>초기화</button>
          <button onClick={() => onApply({ cuisine, region, price })} style={{ flex: 1, height: 52, borderRadius: 13, border: 'none', background: C, color: '#fff', cursor: 'pointer', font: `600 16px 'IBM Plex Sans KR'` }}>적용하기</button>
        </div>
      </div>
    </div>
  )
}
