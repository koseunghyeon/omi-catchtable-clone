import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import Base
from app import models


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    TestSession = sessionmaker(bind=engine, autoflush=False)
    s = TestSession()
    try:
        yield s
    finally:
        s.close()


@pytest.fixture
def restaurant(db):
    r = models.Restaurant(
        name="우노네", category="이탈리안", region="상암",
        address="서울 마포구 월드컵북로48길 33-7", lat=37.5772, lng=126.8946,
        rating=4.6, review_count=1828, price_range="5-10만원", price_level=3,
    )
    db.add(r)
    db.flush()
    db.add_all([
        models.Slot(restaurant_id=r.id, date="2026-07-01", time="17:00", capacity_left=4),
        models.Slot(restaurant_id=r.id, date="2026-07-01", time="19:30", capacity_left=2),
    ])
    db.commit()
    return r


@pytest.fixture
def user(db):
    u = models.User(email="t@example.com", name="홍길동")
    db.add(u)
    db.commit()
    return u
