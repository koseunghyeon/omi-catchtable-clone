"""ORM 모델. 결제·예약금 관련 컬럼은 의도적으로 없음(확정 범위)."""
from __future__ import annotations

from datetime import UTC, date, datetime

from sqlalchemy import JSON, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


def _utcnow() -> datetime:
    return datetime.now(UTC)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String, unique=True, index=True)
    name: Mapped[str] = mapped_column(String)
    phone: Mapped[str | None] = mapped_column(String, default=None)
    picture: Mapped[str | None] = mapped_column(String, default=None)
    created_at: Mapped[datetime] = mapped_column(default=_utcnow)

    reservations: Mapped[list[Reservation]] = relationship(back_populates="user")


class Restaurant(Base):
    __tablename__ = "restaurants"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String, index=True)
    category: Mapped[str] = mapped_column(String, index=True)   # 음식 종류(그룹): 한식/일식/양식/중식/다이닝
    cuisine_label: Mapped[str] = mapped_column(String, default="")  # 세부 라벨: 이탈리안/오마카세/한정식 …
    region: Mapped[str] = mapped_column(String, index=True)     # 지역
    address: Mapped[str] = mapped_column(String)
    lat: Mapped[float] = mapped_column()
    lng: Mapped[float] = mapped_column()
    rating: Mapped[float] = mapped_column(default=0.0)
    review_count: Mapped[int] = mapped_column(default=0)
    price_range: Mapped[str] = mapped_column(String, default="")  # ₩ 기호: ₩₩ / ₩₩₩ / ₩₩₩₩
    price_level: Mapped[int] = mapped_column(default=2)           # ₩ 개수 (정렬/보조)
    tags: Mapped[list[str]] = mapped_column(JSON, default=list)
    business_hours: Mapped[str] = mapped_column(String, default="")
    intro: Mapped[str] = mapped_column(String, default="")
    images: Mapped[list[str]] = mapped_column(JSON, default=list)
    is_popular: Mapped[bool] = mapped_column(default=False)
    is_recommended: Mapped[bool] = mapped_column(default=False)

    menus: Mapped[list[Menu]] = relationship(back_populates="restaurant", cascade="all, delete-orphan")
    reviews: Mapped[list[Review]] = relationship(back_populates="restaurant", cascade="all, delete-orphan")
    slots: Mapped[list[Slot]] = relationship(back_populates="restaurant", cascade="all, delete-orphan")


class Menu(Base):
    __tablename__ = "menus"

    id: Mapped[int] = mapped_column(primary_key=True)
    restaurant_id: Mapped[int] = mapped_column(ForeignKey("restaurants.id"))
    name: Mapped[str] = mapped_column(String)
    price: Mapped[int] = mapped_column()
    description: Mapped[str | None] = mapped_column(String, default=None)
    image: Mapped[str | None] = mapped_column(String, default=None)

    restaurant: Mapped[Restaurant] = relationship(back_populates="menus")


class Review(Base):
    __tablename__ = "reviews"

    id: Mapped[int] = mapped_column(primary_key=True)
    restaurant_id: Mapped[int] = mapped_column(ForeignKey("restaurants.id"))
    author_name: Mapped[str] = mapped_column(String)
    rating: Mapped[float] = mapped_column()
    content: Mapped[str] = mapped_column(String)
    visited_at: Mapped[date] = mapped_column()
    images: Mapped[list[str]] = mapped_column(JSON, default=list)

    restaurant: Mapped[Restaurant] = relationship(back_populates="reviews")


class Slot(Base):
    """예약 가능 시간(잔여석). 휴무일은 슬롯을 생성하지 않음."""
    __tablename__ = "slots"
    __table_args__ = (UniqueConstraint("restaurant_id", "date", "time", name="uq_slot"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    restaurant_id: Mapped[int] = mapped_column(ForeignKey("restaurants.id"))
    date: Mapped[str] = mapped_column(String, index=True)  # "YYYY-MM-DD"
    time: Mapped[str] = mapped_column(String)              # "HH:MM"
    capacity_left: Mapped[int] = mapped_column(default=0)

    restaurant: Mapped[Restaurant] = relationship(back_populates="slots")


class Reservation(Base):
    __tablename__ = "reservations"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    restaurant_id: Mapped[int] = mapped_column(ForeignKey("restaurants.id"))
    date: Mapped[str] = mapped_column(String)   # "YYYY-MM-DD"
    time: Mapped[str] = mapped_column(String)   # "HH:MM"
    party_size: Mapped[int] = mapped_column()
    name: Mapped[str] = mapped_column(String)
    phone: Mapped[str] = mapped_column(String)
    request: Mapped[str | None] = mapped_column(String, default=None)
    seat_type: Mapped[str | None] = mapped_column(String, default=None)
    status: Mapped[str] = mapped_column(String, default="confirmed")  # confirmed | cancelled
    reservation_no: Mapped[str] = mapped_column(String, unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(default=_utcnow)

    user: Mapped[User] = relationship(back_populates="reservations")
    restaurant: Mapped[Restaurant] = relationship()
