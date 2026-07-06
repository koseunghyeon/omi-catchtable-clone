import { useEffect, useRef } from 'react'

// 카카오맵(REQ-CM-06): VITE_KAKAO_MAP_KEY 있으면 실제 SDK, 없으면 좌표 기반 정적+핀.
export interface MapPoint {
  id: number
  name: string
  lat: number
  lng: number
}

const KEY = import.meta.env.VITE_KAKAO_MAP_KEY

declare global {
  interface Window {
    kakao?: any
  }
}

function loadKakao(): Promise<any> {
  return new Promise((resolve, reject) => {
    if (window.kakao?.maps) return resolve(window.kakao)
    const existing = document.getElementById('kakao-sdk')
    const onload = () => window.kakao.maps.load(() => resolve(window.kakao))
    if (existing) {
      existing.addEventListener('load', onload)
      return
    }
    const s = document.createElement('script')
    s.id = 'kakao-sdk'
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KEY}&autoload=false`
    s.onload = onload
    s.onerror = reject
    document.head.appendChild(s)
  })
}

export default function MapView({ points, height = 200 }: { points: MapPoint[]; height?: number }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!KEY || points.length === 0 || !ref.current) return
    let cancelled = false
    loadKakao()
      .then((kakao) => {
        if (cancelled || !ref.current) return
        const center = new kakao.maps.LatLng(points[0].lat, points[0].lng)
        const map = new kakao.maps.Map(ref.current, { center, level: 5 })
        points.forEach((p) => {
          new kakao.maps.Marker({ map, position: new kakao.maps.LatLng(p.lat, p.lng), title: p.name })
        })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [points])

  if (KEY) {
    return <div ref={ref} style={{ height }} className="w-full rounded-2xl border border-line" />
  }

  // ----- 정적 폴백: 좌표를 박스 안에 정규화해 핀 표시 -----
  const lats = points.map((p) => p.lat)
  const lngs = points.map((p) => p.lng)
  const minLat = Math.min(...lats), maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs)
  const norm = (v: number, min: number, max: number) => (max === min ? 0.5 : (v - min) / (max - min))

  return (
    <div
      style={{ height }}
      className="relative w-full overflow-hidden rounded-2xl border border-line bg-cream-3"
      aria-label="지도 (정적)"
    >
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(0deg, transparent 24%, rgba(120,90,60,.12) 25%, transparent 26%), linear-gradient(90deg, transparent 24%, rgba(120,90,60,.12) 25%, transparent 26%)',
          backgroundSize: '32px 32px',
        }}
      />
      {points.map((p) => (
        <div
          key={p.id}
          className="absolute -translate-x-1/2 -translate-y-full"
          style={{
            left: `${10 + norm(p.lng, minLng, maxLng) * 80}%`,
            top: `${90 - norm(p.lat, minLat, maxLat) * 70}%`,
          }}
          title={p.name}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="var(--color-terra)">
            <path d="M12 2C8 2 5 5 5 9c0 5 7 13 7 13s7-8 7-13c0-4-3-7-7-7z" />
            <circle cx="12" cy="9" r="2.6" fill="#fff" />
          </svg>
        </div>
      ))}
      <span className="absolute bottom-2 right-3 text-[10px] text-muted-2">카카오맵 (정적 미리보기)</span>
    </div>
  )
}
