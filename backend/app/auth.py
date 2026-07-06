"""인증: 자체 JWT 발급/검증 + 사용자 조회. 개발 로그인과 실제 Google OAuth가 동일 JWT를 발급."""
from __future__ import annotations

from datetime import UTC, datetime, timedelta

import httpx
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import models
from .config import settings
from .db import get_db

_CREDENTIALS_EXC = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="인증이 필요합니다.",
    headers={"WWW-Authenticate": "Bearer"},
)


def create_access_token(sub: str) -> str:
    payload = {
        "sub": sub,
        "exp": datetime.now(UTC) + timedelta(minutes=settings.jwt_expire_minutes),
    }
    return jwt.encode(payload, settings.secret_key, algorithm=settings.jwt_alg)


def decode_token(token: str) -> str:
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.jwt_alg])
    except jwt.PyJWTError:
        raise _CREDENTIALS_EXC
    sub = payload.get("sub")
    if not sub:
        raise _CREDENTIALS_EXC
    return sub


def upsert_user(db: Session, email: str, name: str, picture: str | None = None) -> models.User:
    user = db.scalars(select(models.User).where(models.User.email == email)).first()
    if user is None:
        user = models.User(email=email, name=name, picture=picture)
        db.add(user)
    else:
        user.name = name or user.name
        if picture:
            user.picture = picture
    db.commit()
    db.refresh(user)
    return user


def verify_google_credential(credential: str) -> dict:
    """Google id_token 검증(실제 OAuth 옵션). 네트워크로 tokeninfo 확인."""
    resp = httpx.get(
        "https://oauth2.googleapis.com/tokeninfo",
        params={"id_token": credential},
        timeout=10,
    )
    if resp.status_code != 200:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Google 인증에 실패했습니다.")
    data = resp.json()
    if settings.google_client_id and data.get("aud") != settings.google_client_id:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Google 클라이언트가 일치하지 않습니다.")
    return data


_bearer = HTTPBearer(auto_error=False)


def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db: Session = Depends(get_db),
) -> models.User:
    """인증 가드: 유효한 Bearer JWT가 없으면 401."""
    if creds is None:
        raise _CREDENTIALS_EXC
    email = decode_token(creds.credentials)
    user = db.scalars(select(models.User).where(models.User.email == email)).first()
    if user is None:
        raise _CREDENTIALS_EXC
    return user
