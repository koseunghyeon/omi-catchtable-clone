"""API 통합 테스트: 인증 가드 + S3→S4→S5→S6→S7 예약 플로우(조회·변경·취소)."""
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.db import Base, get_db
from app import seed as seed_module


@pytest.fixture
def client():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    TestSession = sessionmaker(bind=engine, autoflush=False)
    s = TestSession()
    seed_module.seed(s)
    s.close()

    def override_get_db():
        db = TestSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


def _auth_header(client) -> dict:
    tok = client.post("/api/auth/dev-login", json={"email": "a@b.com", "name": "테스터"}).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


def _find_open(client, rid) -> tuple[str, str]:
    today = date.today()
    for d in range(1, 21):
        day = (today + timedelta(days=d)).isoformat()
        slots = client.get(f"/api/restaurants/{rid}/slots", params={"date": day}).json()["slots"]
        openslots = [s for s in slots if s["capacity_left"] > 0]
        if openslots:
            return day, openslots[0]["time"]
    raise AssertionError("열린 슬롯을 찾지 못함")


def test_health(client):
    assert client.get("/api/health").json()["status"] == "ok"


def test_list_search_detail(client):
    items = client.get("/api/restaurants").json()
    assert len(items) == 6
    only_jp = client.get("/api/restaurants", params={"category": "일식"}).json()
    assert only_jp and all(x["category"] == "일식" for x in only_jp)
    detail = client.get(f"/api/restaurants/{items[0]['id']}").json()
    assert detail["menus"] and detail["reviews"]


def test_home_sections(client):
    home = client.get("/api/home").json()
    assert home["recommended"] and home["popular"] and home["categories"]


def test_reservation_requires_login(client):
    r = client.post("/api/reservations", json={
        "restaurant_id": 1, "date": "2026-07-01", "time": "17:00",
        "party_size": 2, "name": "홍", "phone": "010",
    })
    assert r.status_code == 401  # 인증 가드


def test_full_flow_create_change_cancel(client):
    h = _auth_header(client)
    rid = client.get("/api/restaurants").json()[0]["id"]
    day, time = _find_open(client, rid)

    res = client.post("/api/reservations", json={
        "restaurant_id": rid, "date": day, "time": time,
        "party_size": 2, "name": "홍길동", "phone": "010-1234-5678",
    }, headers=h)
    assert res.status_code == 201
    body = res.json()
    assert body["reservation_no"].startswith("OMI-")
    assert body["status"] == "confirmed"
    rid2 = body["id"]

    up = client.get("/api/reservations", params={"when": "upcoming"}, headers=h).json()
    assert any(x["id"] == rid2 for x in up)

    slots = client.get(f"/api/restaurants/{rid}/slots", params={"date": day}).json()["slots"]
    other = next((x["time"] for x in slots if x["time"] != time and x["capacity_left"] > 0), None)
    if other:
        ch = client.patch(f"/api/reservations/{rid2}", json={
            "date": day, "time": other, "party_size": 2,
        }, headers=h)
        assert ch.status_code == 200 and ch.json()["time"] == other

    cancel = client.delete(f"/api/reservations/{rid2}", headers=h)
    assert cancel.status_code == 200 and cancel.json()["status"] == "cancelled"

    up2 = client.get("/api/reservations", params={"when": "upcoming"}, headers=h).json()
    assert not any(x["id"] == rid2 for x in up2)
