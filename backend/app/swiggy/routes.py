from typing import Dict, Any, List
from fastapi import APIRouter, Depends, HTTPException, status
import aiosqlite

from backend.app.database import get_db
from backend.app.auth.security import get_current_user
from backend.app.models import SwiggyStatusResponse, SwiggyTokenSaveRequest
from backend.app.swiggy.client import (
    fetch_token_from_local_auth_service,
    get_user_addresses
)

router = APIRouter(prefix="/swiggy", tags=["Swiggy Integration"])

@router.get("/status", response_model=SwiggyStatusResponse)
async def get_swiggy_status(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: aiosqlite.Connection = Depends(get_db)
):
    """Check if the current authenticated user has an active Swiggy connection."""
    user_id = current_user["id"]
    cursor = await db.execute(
        "SELECT updated_at FROM swiggy_tokens WHERE user_id = ?",
        (user_id,)
    )
    row = await cursor.fetchone()
    
    return SwiggyStatusResponse(
        is_connected=(row is not None),
        connected=(row is not None),
        user_id=user_id,
        updated_at=str(row["updated_at"]) if row else None
    )

@router.post("/tokens")
async def save_swiggy_token(
    payload: SwiggyTokenSaveRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: aiosqlite.Connection = Depends(get_db)
):
    """Save or update Swiggy OAuth tokens for the authenticated user."""
    user_id = current_user["id"]
    
    await db.execute(
        """
        INSERT INTO swiggy_tokens (user_id, access_token, refresh_token, expires_at, updated_at)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(user_id) DO UPDATE SET
            access_token = excluded.access_token,
            refresh_token = excluded.refresh_token,
            expires_at = excluded.expires_at,
            updated_at = CURRENT_TIMESTAMP
        """,
        (user_id, payload.access_token, payload.refresh_token, payload.expires_in)
    )
    await db.commit()
    
    return {"message": "Swiggy tokens saved successfully", "user_id": user_id}

@router.post("/sync-local")
async def sync_token_from_local_service(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: aiosqlite.Connection = Depends(get_db)
):
    """Sync the Swiggy token from the local Node.js auth service into the current user's profile."""
    try:
        access_token = await fetch_token_from_local_auth_service()
    except Exception as e:
        error_msg = str(e)
        if "401" in error_msg or "Please authenticate with Swiggy first" in error_msg:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Swiggy is not authenticated on port 3001 yet. Please log into Swiggy first by visiting: http://localhost:3001/login"
            )
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to fetch token from Swiggy auth service (port 3001): {error_msg}"
        )
    
    user_id = current_user["id"]
    await db.execute(
        """
        INSERT INTO swiggy_tokens (user_id, access_token, updated_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(user_id) DO UPDATE SET
            access_token = excluded.access_token,
            updated_at = CURRENT_TIMESTAMP
        """,
        (user_id, access_token)
    )
    await db.commit()
    
    return {"message": "Swiggy token synced successfully", "user_id": user_id}

@router.delete("/disconnect")
async def disconnect_swiggy(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: aiosqlite.Connection = Depends(get_db)
):
    """Disconnect the current user's Swiggy account."""
    user_id = current_user["id"]
    await db.execute("DELETE FROM swiggy_tokens WHERE user_id = ?", (user_id,))
    await db.commit()
    return {"message": "Swiggy account disconnected"}

@router.get("/addresses")
async def list_addresses(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: aiosqlite.Connection = Depends(get_db)
):
    """Fetch saved delivery addresses for the user's connected Swiggy account."""
    user_id = current_user["id"]
    cursor = await db.execute(
        "SELECT access_token FROM swiggy_tokens WHERE user_id = ?",
        (user_id,)
    )
    row = await cursor.fetchone()
    if not row or not row["access_token"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Swiggy account not connected. Please connect or sync Swiggy first."
        )
    
    try:
        addresses = await get_user_addresses(row["access_token"])
        return {"addresses": addresses}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Error fetching addresses from Swiggy: {str(e)}"
        )
