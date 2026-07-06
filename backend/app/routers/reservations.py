"""예약 라우터 (전부 인증 필수). 결제·예약금 없음."""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from .. import auth, models, schemas, services
from ..db import get_db

router = APIRouter(prefix="/api", tags=["reservations"])


def _map_error(exc: services.ReservationError) -> HTTPException:
    if isinstance(exc, services.NotFound):
        return HTTPException(status.HTTP_404_NOT_FOUND, str(exc))
    if isinstance(exc, services.Forbidden):
        return HTTPException(status.HTTP_403_FORBIDDEN, str(exc))
    if isinstance(exc, services.SlotUnavailable):
        return HTTPException(status.HTTP_409_CONFLICT, str(exc))
    return HTTPException(status.HTTP_400_BAD_REQUEST, str(exc))


@router.post("/reservations", response_model=schemas.ReservationOut, status_code=201)
def create(
    body: schemas.ReservationCreateIn,
    current: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return services.create_reservation(
            db, current.id,
            restaurant_id=body.restaurant_id, date=body.date, time=body.time,
            party_size=body.party_size, name=body.name, phone=body.phone,
            request=body.request, seat_type=body.seat_type,
        )
    except services.ReservationError as e:
        raise _map_error(e)


@router.get("/reservations", response_model=list[schemas.ReservationOut])
def my_list(
    when: str = Query(default="upcoming", pattern="^(upcoming|past)$"),
    current: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    return services.list_reservations(db, current.id, when)


@router.get("/reservations/{reservation_id}", response_model=schemas.ReservationOut)
def detail(
    reservation_id: int,
    current: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    res = db.get(models.Reservation, reservation_id)
    if res is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "예약을 찾을 수 없습니다.")
    if res.user_id != current.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "본인 예약만 조회할 수 있습니다.")
    return res


@router.patch("/reservations/{reservation_id}", response_model=schemas.ReservationOut)
def change(
    reservation_id: int,
    body: schemas.ReservationChangeIn,
    current: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return services.change_reservation(
            db, current.id, reservation_id,
            date=body.date, time=body.time, party_size=body.party_size,
        )
    except services.ReservationError as e:
        raise _map_error(e)


@router.delete("/reservations/{reservation_id}", response_model=schemas.ReservationOut)
def cancel(
    reservation_id: int,
    current: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return services.cancel_reservation(db, current.id, reservation_id)
    except services.ReservationError as e:
        raise _map_error(e)
