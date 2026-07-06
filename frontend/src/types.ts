// 백엔드 스키마와 1:1 (schemas.py)

export interface User {
  id: number
  email: string
  name: string
  phone?: string | null
  picture?: string | null
}

export interface Menu {
  id: number
  name: string
  price: number
  description?: string | null
  image?: string | null
}

export interface Review {
  id: number
  author_name: string
  rating: number
  content: string
  visited_at: string
  images: string[]
}

export interface RestaurantListItem {
  id: number
  name: string
  category: string
  cuisine_label: string
  region: string
  rating: number
  review_count: number
  price_range: string
  tags: string[]
  images: string[]
  lat: number
  lng: number
}

export interface RestaurantDetail extends RestaurantListItem {
  address: string
  business_hours: string
  intro: string
  menus: Menu[]
  reviews: Review[]
}

export interface Slot {
  time: string
  capacity_left: number
}

export interface SlotsResponse {
  date: string
  slots: Slot[]
}

export interface Reservation {
  id: number
  reservation_no: string
  restaurant_id: number
  date: string
  time: string
  party_size: number
  name: string
  phone: string
  request?: string | null
  seat_type?: string | null
  status: 'confirmed' | 'cancelled'
  restaurant: RestaurantListItem
}

export interface HomeResponse {
  recommended: RestaurantListItem[]
  popular: RestaurantListItem[]
  categories: string[]
}
