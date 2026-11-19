from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, field_validator

# ==========================================
# User & Authentication Schemas
# ==========================================

EMAIL_REGEX = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"

class UserRegisterRequest(BaseModel):
    email: str = Field(..., pattern=EMAIL_REGEX, description="Valid email address")
    password: str = Field(..., min_length=6, description="Minimum 6 characters")
    full_name: Optional[str] = None

class UserLoginRequest(BaseModel):
    email: str = Field(..., pattern=EMAIL_REGEX)
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    email: str
    full_name: Optional[str] = None

class UserProfile(BaseModel):
    id: str
    email: str
    full_name: Optional[str] = None
    created_at: str

# ==========================================
# Swiggy Integration Schemas
# ==========================================

class SwiggyStatusResponse(BaseModel):
    is_connected: bool
    connected: bool = False
    user_id: str
    updated_at: Optional[str] = None

class SwiggyTokenSaveRequest(BaseModel):
    access_token: str
    refresh_token: Optional[str] = None
    expires_in: Optional[int] = None

# ==========================================
# Agent & Session Schemas
# ==========================================

class AgentStartRequest(BaseModel):
    query: str = Field(..., min_length=3, description="The recipe or ingredients query from the user")
    address_id: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    @field_validator("query")
    @classmethod
    def validate_query(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Recipe query cannot be empty or whitespace.")
        return v.strip()

class ShoppingListApprovalRequest(BaseModel):
    approved: bool
    feedback: Optional[str] = ""

class ProductsApprovalRequest(BaseModel):
    products_approved: bool

class OrderApprovalRequest(BaseModel):
    approved: bool
    payment_method: str = "UPI"
    generate_upi_qr: bool = True
    intent_app: Optional[str] = None
    address_id: Optional[str] = None

class SessionSummary(BaseModel):
    session_id: str
    user_id: str
    query: str
    address_id: Optional[str] = None
    status: str
    created_at: str
    updated_at: str

class AgentStepResponse(BaseModel):
    session_id: str
    thread_id: str
    status: str
    stage: str # 'START', 'SHOPPING_LIST_REVIEW', 'INSTAMART_PRODUCT_REVIEW', 'CART_ADDED', 'COMPLETED', 'FAILED'
    data: Dict[str, Any] = {}
    message: Optional[str] = None
