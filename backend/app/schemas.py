"""Pydantic v2 스키마. 결제·예약금 필드 없음(확정 범위)."""
from __future__ import annotations

from datetime import date

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---- 인증 ----
class DevLoginIn(BaseModel):
    email: EmailStr
    name: str = "오미 게스트"


class GoogleLoginIn(BaseModel):
    credential: str  # Google id_token


class UserUpdateIn(BaseModel):
    name: str | None = None
    phone: str | None = None


class UserOut(ORMModel):
    id: int
    email: EmailStr
    name: str
    phone: str | None = None
    picture: str | None = None


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---- 식당 ----
class MenuOut(ORMModel):
    id: int
    name: str
    price: int
    description: str | None = None
    image: str | None = None


class ReviewOut(ORMModel):
    id: int
    author_name: str
    rating: float
    content: str
    visited_at: date
    images: list[str] = []


class RestaurantListItem(ORMModel):
    id: int
    name: str
    category: str
    cuisine_label: str = ""
    region: str
    rating: float
    review_count: int
    price_range: str
    tags: list[str] = []
    images: list[str] = []
    lat: float
    lng: float


class RestaurantDetail(RestaurantListItem):
    address: str
    business_hours: str
    intro: str
    menus: list[MenuOut] = []
    reviews: list[ReviewOut] = []


class SlotOut(BaseModel):
    time: str
    capacity_left: int


class SlotsOut(BaseModel):
    date: str
    slots: list[SlotOut]


# ---- 예약 ----
class ReservationCreateIn(BaseModel):
    restaurant_id: int
    date: str
    time: str
    party_size: int = Field(ge=1, le=20)
    name: str
    phone: str
    request: str | None = None
    seat_type: str | None = None


class ReservationChangeIn(BaseModel):
    date: str
    time: str
    party_size: int = Field(ge=1, le=20)


class ReservationOut(ORMModel):
    id: int
    reservation_no: str
    restaurant_id: int
    date: str
    time: str
    party_size: int
    name: str
    phone: str
    request: str | None = None
    seat_type: str | None = None
    status: str
    restaurant: RestaurantListItem
