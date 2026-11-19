from typing import TypedDict, Optional, List, Dict, Any

class SwiggyState(TypedDict, total=False):
    # Inputs & Authentication
    user_query: str
    swiggy_access_token: str
    addressId: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]

    # Stage 1: Recipe Reasoning & Extraction
    reason_result: str
    extract_result: str
    ingredient_result: Dict[str, Any]
    shopping_list: List[Dict[str, Any]]

    # Stage 2: First HITL Checkpoint (Shopping List)
    approved: bool
    human_feedback: str
    clarification_question: Optional[str]

    # Stage 3: Second HITL Checkpoint (Instamart Products)
    instamart_products: List[Dict[str, Any]]
    total_estimated_cost: Optional[float]
    products_approved: bool

    # Stage 4: Cart Execution & Payment Options
    cart_status: Optional[str]
    cart_result: Optional[Any]
    payment_options: Optional[Any]

    # Stage 5: Third HITL Checkpoint (Order Placement & Payment Approval)
    order_approved: Optional[bool]
    payment_method: Optional[str]  # "UPI", "Cash", etc.
    generate_upi_qr: Optional[bool]
    intent_app: Optional[str]

    # Final Order Confirmation
    order_status: Optional[str]
    order_result: Optional[Any]
