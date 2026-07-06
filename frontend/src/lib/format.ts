// 표기 규칙(REQ-CM-07): 한국어, ₩/원, YYYY.MM.DD(요일), 평점 소수 1자리
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

export function formatDate(iso: string): string {
  // "2026-07-01" → "2026.07.01(수)"
  const [y, m, d] = iso.split('-').map(Number)
  const wd = WEEKDAYS[new Date(y, m - 1, d).getDay()]
  return `${y}.${String(m).padStart(2, '0')}.${String(d).padStart(2, '0')}(${wd})`
}

export function formatWon(value: number): string {
  return `${value.toLocaleString('ko-KR')}원`
}

export function formatRating(value: number): string {
  return value.toFixed(1)
}

export function formatTime(hhmm: string): string {
  // "19:30" → "오후 7:30"
  const [h, m] = hhmm.split(':').map(Number)
  const ampm = h < 12 ? '오전' : '오후'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${ampm} ${h12}:${String(m).padStart(2, '0')}`
}

export function todayISO(): string {
  const n = new Date()
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`
}
