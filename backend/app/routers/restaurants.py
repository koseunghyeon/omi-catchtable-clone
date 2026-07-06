"""식당/검색/홈 라우터 (인증 선택)."""
from math import hypot

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..db import get_db

router = APIRouter(prefix="/api", tags=["restaurants"])

# 거리순 정렬 기준점(서울 시청). 사용자 위치가 없으므로 고정 원점 사용(가정).
_ORIGIN = (37.5665, 126.9780)
_CATEGORIES = ["한식", "일식", "양식", "중식", "오마카세", "다이닝"]


@router.get("/home")
def home(db: Session = Depends(get_db)):
    """S1 홈: 지금 예약 가능(추천) + 인기 급상승(리뷰순) + 카테고리."""
    rows = list(db.scalars(select(models.Restaurant)))
    available = [r for r in rows if r.is_recommended]
    popular = sorted(rows, key=lambda r: r.review_count, reverse=True)
    to_list = lambda xs: [schemas.RestaurantListItem.model_validate(r) for r in xs]
    return {"recommended": to_list(available), "popular": to_list(popular), "categories": _CATEGORIES}


@router.get("/restaurants", response_model=list[schemas.RestaurantListItem])
def list_restaurants(
    db: Session = Depends(get_db),
    q: str | None = None,
    category: list[str] | None = Query(None),   # 음식 종류(그룹) 다중 선택
    region: list[str] | None = Query(None),     # 지역 다중 선택
    price: list[str] | None = Query(None),      # 가격대(₩) 다중 선택
    sort: str = "recommended",
):
    """S2 검색: 키워드 + 필터 3종(음식종류·지역·가격대, 다중) + 정렬."""
    rows = list(db.scalars(select(models.Restaurant)))
    if q:
        ql = q.lower()
        rows = [r for r in rows if ql in (r.name + r.category + r.cuisine_label + r.region).lower()]
    if category:
        rows = [r for r in rows if r.category in category]
    if region:
        rows = [r for r in rows if r.region in region]
    if price:
        rows = [r for r in rows if r.price_range in price]

    if sort == "rating":
        rows.sort(key=lambda r: r.rating, reverse=True)
    elif sort == "reviews":
        rows.sort(key=lambda r: r.review_count, reverse=True)
    elif sort == "distance":
        rows.sort(key=lambda r: hypot(r.lat - _ORIGIN[0], r.lng - _ORIGIN[1]))
    else:  # recommended
        rows.sort(key=lambda r: (not r.is_recommended, -r.rating))
    return [schemas.RestaurantListItem.model_validate(r) for r in rows]


@router.get("/restaurants/{restaurant_id}", response_model=schemas.RestaurantDetail)
def get_restaurant(restaurant_id: int, db: Session = Depends(get_db)):
    """S3 식당 상세."""
    r = db.get(models.Restaurant, restaurant_id)
    if r is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "식당을 찾을 수 없습니다.")
    return r


@router.get("/restaurants/{restaurant_id}/slots", response_model=schemas.SlotsOut)
def get_slots(restaurant_id: int, date: str, db: Session = Depends(get_db)):
    """S4 예약 가능 시간. 마감(잔여 0) 슬롯도 함께 반환해 화면에서 '마감'으로 표시."""
    if db.get(models.Restaurant, restaurant_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "식당을 찾을 수 없습니다.")
    slots = db.scalars(
        select(models.Slot)
        .where(models.Slot.restaurant_id == restaurant_id, models.Slot.date == date)
        .order_by(models.Slot.time)
    ).all()
    return schemas.SlotsOut(
        date=date,
        slots=[schemas.SlotOut(time=s.time, capacity_left=s.capacity_left) for s in slots],
    )
