import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Dict, Optional

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from passlib.context import CryptContext


pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")
ENV = os.getenv("ENV", "development").lower()
_configured_secret = os.getenv("SECRET_KEY")
if ENV == "production" and not _configured_secret:
    raise RuntimeError("SECRET_KEY is required when ENV=production")
SECRET_KEY = _configured_secret or secrets.token_urlsafe(32)
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))

reusable_oauth2 = HTTPBearer(auto_error=False)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return pwd_context.verify(plain_password, hashed_password)
    except (ValueError, TypeError):
        return False


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def _token(payload: dict, expires_delta: timedelta, token_type: str) -> str:
    claims = dict(payload)
    claims.update({"exp": datetime.now(timezone.utc) + expires_delta, "type": token_type})
    return jwt.encode(claims, SECRET_KEY, algorithm=ALGORITHM)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    return _token(data, expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES), "access")


def create_refresh_token(user_id: str) -> str:
    return _token({"sub": str(user_id)}, timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS), "refresh")


def decode_token(token: str, expected_type: Optional[str] = None) -> dict:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError as exc:
        raise HTTPException(status_code=401, detail="Could not validate credentials") from exc
    if expected_type and payload.get("type") != expected_type:
        raise HTTPException(status_code=401, detail="Invalid token type")
    if not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Token subject is required")
    return payload


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(reusable_oauth2)) -> Dict:
    if credentials is None:
        raise HTTPException(status_code=401, detail="Authorization required")
    return decode_token(credentials.credentials, expected_type="access")
