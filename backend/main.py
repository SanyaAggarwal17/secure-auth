import os
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import bcrypt
import jwt
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, EmailStr, Field
from pymongo import ASCENDING
from pymongo.errors import DuplicateKeyError
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
from zxcvbn import zxcvbn

from database import audit_logs_collection, client, users_collection

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY") or os.getenv("JWT_SECRET")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
JWT_COOKIE_NAME = os.getenv("JWT_COOKIE_NAME", "access_token")
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").strip().lower() in {
    "1",
    "true",
    "yes",
    "on",
}
MAX_FAILED_ATTEMPTS = 5
DEFAULT_CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]

if not JWT_SECRET_KEY:
    raise RuntimeError("JWT_SECRET_KEY is not configured in backend/.env.")


def parse_cors_origins(raw_origins: Optional[str]) -> List[str]:
    if not raw_origins:
        return DEFAULT_CORS_ORIGINS

    parsed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
    return parsed_origins or DEFAULT_CORS_ORIGINS


@asynccontextmanager
async def lifespan(_: FastAPI):
    await client.admin.command("ping")
    await users_collection.create_index([("email", ASCENDING)], unique=True)
    await audit_logs_collection.create_index([("created_at", ASCENDING)])
    yield
    client.close()


limiter = Limiter(key_func=get_remote_address, default_limits=[])

app = FastAPI(
    title="Zero-Trust Identity Microservice MVP",
    version="1.0.0",
    lifespan=lifespan,
)
app.state.limiter = limiter


@app.exception_handler(RateLimitExceeded)
async def rate_limit_exceeded_handler(_: Request, __: RateLimitExceeded):
    return JSONResponse(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        content={"detail": "Rate limit exceeded. Please wait before trying again."},
    )


app.add_middleware(
    CORSMiddleware,
    allow_origins=parse_cors_origins(os.getenv("CORS_ORIGINS")),
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


class PasswordStrengthRequest(BaseModel):
    password: str = Field(min_length=1, max_length=256)


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=256)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=256)


class PasswordStrengthResponse(BaseModel):
    score: int = Field(ge=0, le=4)
    warning: Optional[str] = None
    suggestions: List[str] = Field(default_factory=list)


class MessageResponse(BaseModel):
    message: str


class LoginResponse(BaseModel):
    message: str
    expires_in: int


class SessionResponse(BaseModel):
    email: EmailStr
    status: str
    expires_at: datetime


def normalize_email(email: EmailStr) -> str:
    return str(email).strip().lower()


def hash_password(password: str) -> str:
    password_bytes = password.encode("utf-8")
    return bcrypt.hashpw(password_bytes, bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    password_bytes = password.encode("utf-8")
    password_hash_bytes = password_hash.encode("utf-8")
    return bcrypt.checkpw(password_bytes, password_hash_bytes)


def create_access_token(email: str) -> str:
    issued_at = datetime.now(timezone.utc)
    expires_at = issued_at + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {
        "sub": email,
        "iat": issued_at,
        "exp": expires_at,
    }
    return jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        key=JWT_COOKIE_NAME,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        path="/",
    )


def decode_access_token(token: str) -> Dict[str, Any]:
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please log in again.",
        ) from exc
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid session. Please log in again.",
        ) from exc

    subject = payload.get("sub")
    if not isinstance(subject, str) or not subject.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid session. Please log in again.",
        )

    return payload


def get_token_expiration(payload: Dict[str, Any]) -> datetime:
    exp_claim = payload.get("exp")

    if isinstance(exp_claim, datetime):
        return exp_claim.astimezone(timezone.utc)

    if isinstance(exp_claim, (int, float)):
        return datetime.fromtimestamp(exp_claim, tz=timezone.utc)

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid session. Please log in again.",
    )


async def get_current_session(request: Request) -> SessionResponse:
    token = request.cookies.get(JWT_COOKIE_NAME)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    payload = decode_access_token(token)
    email = normalize_email(payload["sub"])
    user = await users_collection.find_one({"email": email}, {"_id": 0, "email": 1, "status": 1})

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid session. Please log in again.",
        )

    user_status = str(user.get("status", "unknown"))
    if user_status != "active":
        raise HTTPException(
            status_code=status.HTTP_423_LOCKED,
            detail="Account is not currently active.",
        )

    return SessionResponse(
        email=email,
        status=user_status,
        expires_at=get_token_expiration(payload),
    )


def build_strength_response(password: str) -> PasswordStrengthResponse:
    analysis = zxcvbn(password)
    feedback = analysis.get("feedback") or {}
    warning = feedback.get("warning") or None
    suggestions = [suggestion for suggestion in feedback.get("suggestions", []) if suggestion]

    return PasswordStrengthResponse(
        score=int(analysis.get("score", 0)),
        warning=warning,
        suggestions=suggestions,
    )


async def write_audit_log(
    request: Request,
    email: str,
    event_type: str,
    outcome: str,
    details: Optional[str] = None,
) -> None:
    await audit_logs_collection.insert_one(
        {
            "email": email,
            "event_type": event_type,
            "outcome": outcome,
            "details": details,
            "ip_address": get_remote_address(request),
            "user_agent": request.headers.get("user-agent"),
            "created_at": datetime.now(timezone.utc),
        }
    )


@app.post("/api/check-strength", response_model=PasswordStrengthResponse)
@limiter.limit("30/minute")
async def check_password_strength(
    request: Request,
    payload: PasswordStrengthRequest,
) -> PasswordStrengthResponse:
    return build_strength_response(payload.password)


@app.post(
    "/api/register",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("5/minute")
async def register_user(request: Request, payload: RegisterRequest) -> MessageResponse:
    email = normalize_email(payload.email)
    existing_user = await users_collection.find_one({"email": email}, {"_id": 1})

    if existing_user:
        await write_audit_log(
            request,
            email,
            "registration_failed",
            "error",
            "Account already exists",
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user_document = {
        "email": email,
        "password_hash": hash_password(payload.password),
        "failed_attempts": 0,
        "status": "active",
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
    }

    try:
        await users_collection.insert_one(user_document)
    except DuplicateKeyError as exc:
        await write_audit_log(
            request,
            email,
            "registration_failed",
            "error",
            "Duplicate registration attempt",
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        ) from exc

    await write_audit_log(request, email, "registration_success", "success")
    return MessageResponse(message="Registration successful. You can sign in now.")


@app.post("/api/login", response_model=LoginResponse)
@limiter.limit("5/minute")
async def login_user(request: Request, response: Response, payload: LoginRequest) -> LoginResponse:
    email = normalize_email(payload.email)
    user = await users_collection.find_one({"email": email})

    if not user:
        await write_audit_log(request, email, "login_failed", "error", "Invalid credentials")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    if user.get("status") == "locked":
        await write_audit_log(
            request,
            email,
            "login_failed",
            "error",
            "Locked account login attempt",
        )
        raise HTTPException(
            status_code=status.HTTP_423_LOCKED,
            detail="Account is locked due to repeated failed login attempts.",
        )

    password_hash = user.get("password_hash")
    if not password_hash or not verify_password(payload.password, password_hash):
        failed_attempts = int(user.get("failed_attempts", 0)) + 1
        account_locked = failed_attempts >= MAX_FAILED_ATTEMPTS

        update_fields = {
            "failed_attempts": failed_attempts,
            "updated_at": datetime.now(timezone.utc),
        }
        if account_locked:
            update_fields["status"] = "locked"

        await users_collection.update_one(
            {"_id": user["_id"]},
            {"$set": update_fields},
        )

        failure_message = (
            "Account is locked due to repeated failed login attempts."
            if account_locked
            else "Invalid credentials"
        )
        await write_audit_log(request, email, "login_failed", "error", failure_message)

        raise HTTPException(
            status_code=(
                status.HTTP_423_LOCKED if account_locked else status.HTTP_401_UNAUTHORIZED
            ),
            detail=failure_message,
        )

    await users_collection.update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "failed_attempts": 0,
                "status": "active",
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )

    access_token = create_access_token(email)
    response.set_cookie(
        key=JWT_COOKIE_NAME,
        value=access_token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )
    await write_audit_log(request, email, "login_success", "success")

    return LoginResponse(
        message="Login successful. Session established.",
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


@app.get("/api/me", response_model=SessionResponse)
@limiter.limit("30/minute")
async def read_current_session(request: Request) -> SessionResponse:
    return await get_current_session(request)


@app.post("/api/logout", response_model=MessageResponse)
@limiter.limit("10/minute")
async def logout_user(request: Request, response: Response) -> MessageResponse:
    token = request.cookies.get(JWT_COOKIE_NAME)
    if token:
        try:
            payload = decode_access_token(token)
        except HTTPException:
            payload = None
        else:
            await write_audit_log(
                request,
                normalize_email(payload["sub"]),
                "logout_success",
                "success",
            )

    clear_session_cookie(response)
    return MessageResponse(message="You have been logged out.")
