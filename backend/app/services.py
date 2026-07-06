"""예약 도메인 로직. 결제·예약금 없음(확정 범위).

슬롯 capacity_left = 잔여 좌석 수. 예약은 party_size 만큼 차감, 취소/변경 시 복구.
"""
from __future__ import annotations

import random
from datetime import date as date_cls

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import models


class ReservationError(Exception):
    """예약 도메인 오류 베이스."""


class SlotUnavailable(ReservationError):
    """해당 일시에 예약 가능한 잔여석이 없음."""


class NotFound(ReservationError):
    """대상 리소스 없음."""


class Forbidden(ReservationError):
    """본인 예약이 아님."""


def get_available_slots(db: Session, restaurant_id: int, date: str) -> list[models.Slot]:
    """특정 식당·날짜의 잔여석이 있는 슬롯(시간) 목록. 휴무일/마감은 비어 있음."""
    stmt = (
        select(models.Slot)
        .where(
            models.Slot.restaurant_id == restaurant_id,
            models.Slot.date == date,
            models.Slot.capacity_left > 0,
        )
        .order_by(models.Slot.time)
    )
    return list(db.scalars(stmt))


def _find_slot(db: Session, restaurant_id: int, date: str, time: str) -> models.Slot | None:
    stmt = select(models.Slot).where(
        models.Slot.restaurant_id == restaurant_id,
        models.Slot.date == date,
        models.Slot.time == time,
    )
    return db.scalars(stmt).first()


def _generate_reservation_no(db: Session, date: str) -> str:
    base = "OMI-" + date.replace("-", "")
    for _ in range(50):
        no = f"{base}-{random.randint(0, 9999):04d}"
        exists = db.scalars(
            select(models.Reservation).where(models.Reservation.reservation_no == no)
        ).first()
        if not exists:
            return no
    raise ReservationError("예약번호 생성 실패")


def create_reservation(
    db: Session,
    user_id: int,
    *,
    restaurant_id: int,
    date: str,
    time: str,
    party_size: int,
    name: str,
    phone: str,
    request: str | None = None,
    seat_type: str | None = None,
) -> models.Reservation:
    slot = _find_slot(db, restaurant_id, date, time)
    if slot is None or slot.capacity_left < party_size:
        raise SlotUnavailable("선택한 일시에 예약 가능한 좌석이 없습니다.")

    slot.capacity_left -= party_size
    res = models.Reservation(
        user_id=user_id,
        restaurant_id=restaurant_id,
        date=date,
        time=time,
        party_size=party_size,
        name=name,
        phone=phone,
        request=request,
        seat_type=seat_type,
        status="confirmed",
        reservation_no=_generate_reservation_no(db, date),
    )
    db.add(res)
    db.commit()
    db.refresh(res)
    return res


def _owned_active(db: Session, user_id: int, reservation_id: int) -> models.Reservation:
    res = db.get(models.Reservation, reservation_id)
    if res is None:
        raise NotFound("예약을 찾을 수 없습니다.")
    if res.user_id != user_id:
        raise Forbidden("본인 예약만 변경/취소할 수 있습니다.")
    return res


def change_reservation(
    db: Session,
    user_id: int,
    reservation_id: int,
    *,
    date: str,
    time: str,
    party_size: int,
) -> models.Reservation:
    res = _owned_active(db, user_id, reservation_id)
    if res.status == "cancelled":
        raise ReservationError("취소된 예약은 변경할 수 없습니다.")

    old_slot = _find_slot(db, res.restaurant_id, res.date, res.time)
    if old_slot is not None:
        old_slot.capacity_left += res.party_size  # 기존 좌석 복구

    new_slot = _find_slot(db, res.restaurant_id, date, time)
    if new_slot is None or new_slot.capacity_left < party_size:
        if old_slot is not None:  # 복구 롤백
            old_slot.capacity_left -= res.party_size
        raise SlotUnavailable("변경하려는 일시에 좌석이 부족합니다.")

    new_slot.capacity_left -= party_size
    res.date, res.time, res.party_size = date, time, party_size
    db.commit()
    db.refresh(res)
    return res


def cancel_reservation(db: Session, user_id: int, reservation_id: int) -> models.Reservation:
    res = _owned_active(db, user_id, reservation_id)
    if res.status == "cancelled":
        return res  # 멱등
    slot = _find_slot(db, res.restaurant_id, res.date, res.time)
    if slot is not None:
        slot.capacity_left += res.party_size
    res.status = "cancelled"
    db.commit()
    db.refresh(res)
    return res


def list_reservations(
    db: Session,
    user_id: int,
    when: str,
    today: str | None = None,
) -> list[models.Reservation]:
    today = today or date_cls.today().isoformat()
    stmt = select(models.Reservation).where(models.Reservation.user_id == user_id)
    rows = list(db.scalars(stmt))
    if when == "upcoming":
        items = [r for r in rows if r.status == "confirmed" and r.date >= today]
        items.sort(key=lambda r: (r.date, r.time))
    else:  # past: 지난 날짜 또는 취소된 예약
        items = [r for r in rows if r.status == "cancelled" or r.date < today]
        items.sort(key=lambda r: (r.date, r.time), reverse=True)
    return items
