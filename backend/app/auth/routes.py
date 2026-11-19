import uuid
from typing import Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
import aiosqlite

from backend.app.database import get_db
from backend.app.models import (
    UserRegisterRequest,
    UserLoginRequest,
    TokenResponse,
    UserProfile
)
from backend.app.auth.security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(
    payload: UserRegisterRequest,
    db: aiosqlite.Connection = Depends(get_db)
):
    """Register a new user account."""
    email_clean = payload.email.lower().strip()
    
    # Check if user already exists
    cursor = await db.execute("SELECT id FROM users WHERE email = ?", (email_clean,))
    existing = await cursor.fetchone()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email already exists"
        )
    
    user_id = str(uuid.uuid4())
    hashed_pwd = hash_password(payload.password)
    
    await db.execute(
        """
        INSERT INTO users (id, email, hashed_password, full_name)
        VALUES (?, ?, ?, ?)
        """,
        (user_id, email_clean, hashed_pwd, payload.full_name)
    )
    await db.commit()
    
    # Generate token
    token = create_access_token({"sub": user_id, "email": email_clean})
    
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user_id=user_id,
        email=email_clean,
        full_name=payload.full_name
    )

@router.post("/login", response_model=TokenResponse)
async def login(
    payload: UserLoginRequest,
    db: aiosqlite.Connection = Depends(get_db)
):
    """Log in an existing user and retrieve a JWT access token."""
    email_clean = payload.email.lower().strip()
    
    cursor = await db.execute(
        "SELECT id, email, hashed_password, full_name FROM users WHERE email = ?",
        (email_clean,)
    )
    user = await cursor.fetchone()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    if not verify_password(payload.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    token = create_access_token({"sub": user["id"], "email": user["email"]})
    
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user_id=user["id"],
        email=user["email"],
        full_name=user["full_name"]
    )

@router.get("/me", response_model=UserProfile)
async def get_me(current_user: Dict[str, Any] = Depends(get_current_user)):
    """Retrieve the current logged-in user profile."""
    return UserProfile(
        id=current_user["id"],
        email=current_user["email"],
        full_name=current_user.get("full_name"),
        created_at=str(current_user.get("created_at"))
    )
