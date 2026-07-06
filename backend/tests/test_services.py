"""예약 도메인 로직 TDD. 결제·예약금 개념은 없음(확정 범위)."""
import pytest

from app import services, models


def test_available_slots_returns_open_times(db, restaurant):
    slots = services.get_available_slots(db, restaurant.id, "2026-07-01")
    assert {s.time for s in slots} == {"17:00", "19:30"}


def test_available_slots_excludes_zero_capacity(db, restaurant):
    z = next(s for s in restaurant.slots if s.time == "19:30")
    z.capacity_left = 0
    db.commit()
    slots = services.get_available_slots(db, restaurant.id, "2026-07-01")
    assert {s.time for s in slots} == {"17:00"}


def test_create_reservation_decrements_and_generates_no(db, restaurant, user):
    res = services.create_reservation(
        db, user.id, restaurant_id=restaurant.id, date="2026-07-01",
        time="17:00", party_size=2, name="홍길동", phone="010-0000-0000",
    )
    assert res.status == "confirmed"
    assert res.reservation_no.startswith("OMI-")
    caps = {s.time: s.capacity_left for s in services.get_available_slots(db, restaurant.id, "2026-07-01")}
    assert caps["17:00"] == 2  # 4 - 2


def test_create_reservation_insufficient_capacity_raises(db, restaurant, user):
    with pytest.raises(services.SlotUnavailable):
        services.create_reservation(
            db, user.id, restaurant_id=restaurant.id, date="2026-07-01",
            time="19:30", party_size=5, name="x", phone="010",
        )


def test_change_reservation_moves_capacity(db, restaurant, user):
    res = services.create_reservation(
        db, user.id, restaurant_id=restaurant.id, date="2026-07-01",
        time="17:00", party_size=2, name="홍", phone="010",
    )
    changed = services.change_reservation(
        db, user.id, res.id, date="2026-07-01", time="19:30", party_size=2,
    )
    assert changed.time == "19:30"
    caps = {s.time: s.capacity_left for s in services.get_available_slots(db, restaurant.id, "2026-07-01")}
    assert caps.get("17:00") == 4       # 이전 슬롯 복구
    assert "19:30" not in caps          # 2 - 2 = 0 → 목록에서 제외


def test_cancel_restores_capacity_and_hides_from_upcoming(db, restaurant, user):
    res = services.create_reservation(
        db, user.id, restaurant_id=restaurant.id, date="2026-07-01",
        time="17:00", party_size=2, name="홍", phone="010",
    )
    services.cancel_reservation(db, user.id, res.id)
    caps = {s.time: s.capacity_left for s in services.get_available_slots(db, restaurant.id, "2026-07-01")}
    assert caps["17:00"] == 4
    assert services.list_reservations(db, user.id, "upcoming", today="2026-06-01") == []


def test_cancel_others_reservation_forbidden(db, restaurant, user):
    other = models.User(email="o@example.com", name="남")
    db.add(other)
    db.commit()
    res = services.create_reservation(
        db, user.id, restaurant_id=restaurant.id, date="2026-07-01",
        time="17:00", party_size=2, name="홍", phone="010",
    )
    with pytest.raises(services.Forbidden):
        services.cancel_reservation(db, other.id, res.id)


def test_list_upcoming_vs_past(db, restaurant, user):
    services.create_reservation(
        db, user.id, restaurant_id=restaurant.id, date="2026-07-01",
        time="17:00", party_size=2, name="홍", phone="010",
    )
    up = services.list_reservations(db, user.id, "upcoming", today="2026-06-01")
    past = services.list_reservations(db, user.id, "past", today="2026-06-01")
    assert len(up) == 1 and len(past) == 0
