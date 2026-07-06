"""시드 데이터 — 디자인(오미 예약앱.dc.html)의 식당/메뉴/사진/슬롯에 맞춤.

좌표 포함(카카오맵 핀). 결제·예약금 개념 없음.
"""
from __future__ import annotations

from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import models


def _unsplash(photo_id: str, w: int = 800, h: int = 600) -> str:
    return f"https://images.unsplash.com/{photo_id}?auto=format&fit=crop&w={w}&h={h}&q=72"


# (name, category(group), cuisine_label, region, address, lat, lng, rating, reviews, price(₩), level,
#  hours, intro, tags, recommended(availSoon), popular, [unsplash ids], [menu(name,price)])
_DATA = [
    ("라트라", "양식", "이탈리안", "한남동", "서울 용산구 한남대로27길 12", 37.5340, 127.0016, 4.8, 1240, "₩₩₩", 3,
     "11:30 - 22:00 · 매주 월 휴무", "한남동 골목의 아늑한 이탈리안 다이닝", ["데이트", "와인페어링"], True, True,
     ["photo-1551183053-bf91a1d81141", "photo-1414235077428-338989a2e8c0", "photo-1504674900247-0877df9cc836", "photo-1540189549336-e6e99c3679fe"],
     [("트러플 탈리아텔레", 32000), ("포르치니 리조토", 29000), ("티본 스테이크 500g", 78000), ("부라타 카프레제", 21000)]),
    ("스시 무겐", "일식", "오마카세", "청담동", "서울 강남구 도산대로51길 20", 37.5256, 127.0537, 4.9, 860, "₩₩₩₩", 4,
     "12:00 - 22:00 · 매주 월 휴무", "정갈한 에도마에 스시 오마카세", ["오마카세", "기념일"], True, False,
     ["photo-1579871494447-9811cf80d66c", "photo-1553621042-f6e147245754", "photo-1517248135467-4c7edcad34c4", "photo-1559339352-11d035aa65de"],
     [("런치 오마카세 12피스", 90000), ("디너 오마카세 18피스", 180000), ("사케 페어링", 60000)]),
    ("목련식당", "한식", "한정식", "성수동", "서울 성동구 연무장길 33", 37.5446, 127.0560, 4.7, 2100, "₩₩", 2,
     "11:00 - 21:30 · 매주 월 휴무", "제철 재료로 차린 모던 한정식", ["모임", "가성비"], True, True,
     ["photo-1504674900247-0877df9cc836", "photo-1546069901-ba9599a7e63c", "photo-1540189549336-e6e99c3679fe", "photo-1414235077428-338989a2e8c0"],
     [("목련 한상 2인", 46000), ("도미 맑은탕", 38000), ("전복 솥밥", 22000), ("모둠전", 19000)]),
    ("빠넬로", "양식", "파스타바", "연남동", "서울 마포구 동교로38길 9", 37.5631, 126.9255, 4.6, 940, "₩₩", 2,
     "11:30 - 21:00 · 매주 월 휴무", "연남동 캐주얼 파스타 바", ["캐주얼", "파스타"], False, False,
     ["photo-1551183053-bf91a1d81141", "photo-1559339352-11d035aa65de", "photo-1540189549336-e6e99c3679fe", "photo-1504674900247-0877df9cc836"],
     [("감바스 알 아히요", 18000), ("라구 파파르델레", 21000), ("마르게리타", 16000)]),
    ("차이797", "중식", "모던 중식", "광화문", "서울 종로구 새문안로5길 7", 37.5723, 126.9769, 4.5, 1530, "₩₩₩", 3,
     "11:30 - 22:00 · 매주 월 휴무", "코스로 즐기는 모던 중식", ["비즈니스", "코스"], False, False,
     ["photo-1559339352-11d035aa65de", "photo-1517248135467-4c7edcad34c4", "photo-1504674900247-0877df9cc836", "photo-1540189549336-e6e99c3679fe"],
     [("멘보샤", 24000), ("마라 칠리프론", 29000), ("불도장 1인", 58000)]),
    ("온도", "다이닝", "모던 한식", "한남동", "서울 용산구 이태원로55가길 26", 37.5347, 127.0008, 4.8, 720, "₩₩₩", 3,
     "17:00 - 23:00 · 매주 월 휴무", "한남동 분위기 모던 한식 다이닝", ["분위기", "모던한식"], True, False,
     ["photo-1517248135467-4c7edcad34c4", "photo-1414235077428-338989a2e8c0", "photo-1546069901-ba9599a7e63c", "photo-1579871494447-9811cf80d66c"],
     [("셰프 테이스팅 코스", 110000), ("한우 채끝 구이", 62000), ("제철 나물 한 접시", 17000)]),
]

# 디자인의 리뷰(공통 3건)
_REVIEWS = [
    ("정O욱", 5.0, "분위기도 좋고 코스 구성이 알찼어요. 기념일에 딱입니다."),
    ("김O연", 4.0, "전반적으로 만족. 웨이팅이 조금 있었지만 음식은 훌륭했습니다."),
    ("이O진", 5.0, "재방문 의사 100%. 직원분들이 친절하셨어요."),
]

# 디자인 시간대: 13:00·19:00 은 '마감'(capacity 0)
_TIMES = ["12:00", "12:30", "13:00", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30"]
_CLOSED = {"13:00", "19:00"}


def seed(db: Session, days: int = 46) -> None:
    """비어 있을 때만 시드(멱등). 오늘부터 days일, 매주 월요일 휴무."""
    if db.scalars(select(models.Restaurant)).first():
        return

    today = date.today()
    for idx, row in enumerate(_DATA):
        (name, category, cuisine_label, region, address, lat, lng, rating, reviews, price,
         level, hours, intro, tags, rec, pop, imgs, menus) = row
        r = models.Restaurant(
            name=name, category=category, cuisine_label=cuisine_label, region=region,
            address=address, lat=lat, lng=lng, rating=rating, review_count=reviews,
            price_range=price, price_level=level, business_hours=hours, intro=intro,
            tags=tags, images=[_unsplash(i, 1000, 680) for i in imgs],
            is_recommended=rec, is_popular=pop,
        )
        db.add(r)
        db.flush()
        for mn, mp in menus:
            db.add(models.Menu(restaurant_id=r.id, name=mn, price=mp))
        for ai, (an, ar, ac) in enumerate(_REVIEWS):
            db.add(models.Review(restaurant_id=r.id, author_name=an, rating=ar, content=ac,
                                 visited_at=today - timedelta(days=ai * 30 + 5), images=[]))
        for d in range(0, days + 1):
            day = today + timedelta(days=d)
            if day.weekday() == 0:  # 월요일 휴무
                continue
            for t in _TIMES:
                cap = 0 if t in _CLOSED else 8
                db.add(models.Slot(restaurant_id=r.id, date=day.isoformat(), time=t, capacity_left=cap))
    db.commit()
