// fetch 래퍼: JWT 헤더 자동 첨부, 에러를 ApiError로 정규화.
import type {
  HomeResponse,
  Reservation,
  RestaurantDetail,
  RestaurantListItem,
  SlotsResponse,
  User,
} from '../types'

const BASE = import.meta.env.VITE_API_BASE || '/api'
const TOKEN_KEY = 'omi_token'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}
export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token)
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body) headers.set('Content-Type', 'application/json')
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(`${BASE}${path}`, { ...options, headers })
  if (!res.ok) {
    let detail = `요청 실패 (${res.status})`
    try {
      const data = await res.json()
      if (data?.detail) detail = typeof data.detail === 'string' ? data.detail : detail
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, detail)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const api = {
  // 인증
  devLogin: (email: string, name: string) =>
    request<{ access_token: string; user: User }>('/auth/dev-login', {
      method: 'POST',
      body: JSON.stringify({ email, name }),
    }),
  googleLogin: (credential: string) =>
    request<{ access_token: string; user: User }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    }),
  me: () => request<User>('/auth/me'),
  updateMe: (body: { name?: string; phone?: string }) =>
    request<User>('/users/me', { method: 'PATCH', body: JSON.stringify(body) }),

  // 식당 / 검색 / 홈
  home: () => request<HomeResponse>('/home'),
  restaurants: (params: {
    q?: string
    sort?: string
    category?: string[]
    region?: string[]
    price?: string[]
  } = {}) => {
    const sp = new URLSearchParams()
    if (params.q) sp.set('q', params.q)
    if (params.sort) sp.set('sort', params.sort)
    for (const key of ['category', 'region', 'price'] as const)
      (params[key] ?? []).forEach((v) => sp.append(key, v))
    const qs = sp.toString()
    return request<RestaurantListItem[]>(`/restaurants${qs ? `?${qs}` : ''}`)
  },
  restaurant: (id: number) => request<RestaurantDetail>(`/restaurants/${id}`),
  slots: (id: number, date: string) =>
    request<SlotsResponse>(`/restaurants/${id}/slots?date=${date}`),

  // 예약 (인증 필요)
  createReservation: (body: {
    restaurant_id: number
    date: string
    time: string
    party_size: number
    name: string
    phone: string
    request?: string
    seat_type?: string
  }) => request<Reservation>('/reservations', { method: 'POST', body: JSON.stringify(body) }),
  myReservations: (when: 'upcoming' | 'past') =>
    request<Reservation[]>(`/reservations?when=${when}`),
  reservation: (id: number) => request<Reservation>(`/reservations/${id}`),
  changeReservation: (id: number, body: { date: string; time: string; party_size: number }) =>
    request<Reservation>(`/reservations/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  cancelReservation: (id: number) =>
    request<Reservation>(`/reservations/${id}`, { method: 'DELETE' }),
}
