"""인증 라우터: 개발 로그인 + 실제 Google OAuth(옵션) + 내 정보."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import auth, models, schemas
from ..config import settings
from ..db import get_db

router = APIRouter(prefix="/api", tags=["auth"])


@router.post("/auth/dev-login", response_model=schemas.TokenOut)
def dev_login(body: schemas.DevLoginIn, db: Session = Depends(get_db)):
    """키 없이 동작하는 개발용 로그인. 동일한 자체 JWT를 발급한다."""
    if not settings.allow_dev_login:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "개발 로그인이 비활성화되어 있습니다.")
    user = auth.upsert_user(db, email=body.email, name=body.name)
    token = auth.create_access_token(sub=user.email)
    return schemas.TokenOut(access_token=token, user=schemas.UserOut.model_validate(user))


@router.post("/auth/google", response_model=schemas.TokenOut)
def google_login(body: schemas.GoogleLoginIn, db: Session = Depends(get_db)):
    """실제 Google OAuth: id_token 검증 후 동일 JWT 발급."""
    info = auth.verify_google_credential(body.credential)
    user = auth.upsert_user(
        db,
        email=info["email"],
        name=info.get("name", info["email"].split("@")[0]),
        picture=info.get("picture"),
    )
    token = auth.create_access_token(sub=user.email)
    return schemas.TokenOut(access_token=token, user=schemas.UserOut.model_validate(user))


@router.get("/auth/me", response_model=schemas.UserOut)
def me(current: models.User = Depends(auth.get_current_user)):
    return current


@router.patch("/users/me", response_model=schemas.UserOut)
def update_me(
    body: schemas.UserUpdateIn,
    current: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    """전화번호 등 보강(REQ-S0-03: Google 미보유 연락처 수집)."""
    if body.name is not None:
        current.name = body.name
    if body.phone is not None:
        current.phone = body.phone
    db.commit()
    db.refresh(current)
    return current
