import uuid
from typing import Dict, Any, List, Optional, Tuple
from fastapi import APIRouter, Depends, HTTPException, status
import aiosqlite
from langgraph.types import Command

from backend.app.database import get_db, CheckpointerManager
from backend.app.auth.security import get_current_user
from backend.app.models import (
    AgentStartRequest,
    ShoppingListApprovalRequest,
    ProductsApprovalRequest,
    OrderApprovalRequest,
    AgentStepResponse,
    SessionSummary
)
from backend.app.agent.workflow import create_shopping_graph
from backend.app.agent.utils import extract_bridge_url

router = APIRouter(prefix="/agent", tags=["Agent Workflow"])

_cached_app = None

async def get_agent_app():
    """Retrieve or initialize the compiled LangGraph workflow with persistent checkpointer."""
    global _cached_app
    if _cached_app is None:
        saver = await CheckpointerManager.get_checkpointer()
        _cached_app = create_shopping_graph(checkpointer=saver)
    return _cached_app

def _get_thread_id(user_id: str, session_id: str) -> str:
    return f"user_{user_id}:session_{session_id}"

def _extract_interrupt_info(state_snapshot: Any) -> Tuple[str, Dict[str, Any], str]:
    """Helper to extract stage, payload, and next status from LangGraph state snapshot."""
    if not state_snapshot.next:
        return "COMPLETED", {}, "Workflow completed"

    if state_snapshot.tasks and state_snapshot.tasks[0].interrupts:
        interrupt_val = state_snapshot.tasks[0].interrupts[0].value
        stage = interrupt_val.get("stage", "UNKNOWN_INTERRUPT")
        message = interrupt_val.get("message", "Approval required")
        return stage, interrupt_val, message

    return "IN_PROGRESS", {}, "Executing next steps"

@router.post("/start", response_model=AgentStepResponse)
async def start_shopping_session(
    payload: AgentStartRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: aiosqlite.Connection = Depends(get_db)
):
    """Start a new recipe-to-cart AI workflow and pause at Checkpoint 1 (Shopping List Review)."""
    user_id = current_user["id"]

    # 1. Verify user has a connected Swiggy account
    cursor = await db.execute(
        "SELECT access_token FROM swiggy_tokens WHERE user_id = ?",
        (user_id,)
    )
    swiggy_row = await cursor.fetchone()
    if not swiggy_row or not swiggy_row["access_token"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Swiggy account not connected. Please connect or sync your Swiggy account first."
        )

    clean_query = payload.query.strip()
    if not clean_query:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Recipe query cannot be empty. Please describe what you would like to cook."
        )

    swiggy_token = swiggy_row["access_token"]
    session_id = str(uuid.uuid4())
    thread_id = _get_thread_id(user_id, session_id)

    # 2. Record new session in DB
    await db.execute(
        """
        INSERT INTO agent_sessions (session_id, user_id, query, address_id, status)
        VALUES (?, ?, ?, ?, 'STARTING')
        """,
        (session_id, user_id, clean_query, payload.address_id)
    )
    await db.commit()

    # 3. Launch LangGraph execution
    app = await get_agent_app()
    config = {"configurable": {"thread_id": thread_id}}

    initial_state = {
        "user_query": clean_query,
        "swiggy_access_token": swiggy_token,
        "addressId": payload.address_id,
        "latitude": payload.latitude,
        "longitude": payload.longitude,
    }

    try:
        # Runs reason & extract -> ingredient -> hits human_approval_node interrupt
        await app.ainvoke(initial_state, config=config)
    except Exception as e:
        await db.execute(
            "UPDATE agent_sessions SET status = 'FAILED', updated_at = CURRENT_TIMESTAMP WHERE session_id = ?",
            (session_id,)
        )
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Agent execution failed: {str(e)}"
        )

    # 4. Read state at interrupt
    state = await app.aget_state(config)
    stage, interrupt_val, message = _extract_interrupt_info(state)

    status_str = "SHOPPING_LIST_REVIEW" if stage == "shopping_list_approval" else stage
    await db.execute(
        "UPDATE agent_sessions SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE session_id = ?",
        (status_str, session_id)
    )
    await db.commit()

    return AgentStepResponse(
        session_id=session_id,
        thread_id=thread_id,
        status="PAUSED_AT_CHECKPOINT",
        stage=stage,
        data={
            "shopping_list": state.values.get("shopping_list", []),
            "reason_result": state.values.get("reason_result"),
            "extract_result": state.values.get("extract_result"),
        },
        message=message
    )

@router.post("/sessions/{session_id}/resume-ingredients", response_model=AgentStepResponse)
async def resume_shopping_list_approval(
    session_id: str,
    payload: ShoppingListApprovalRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: aiosqlite.Connection = Depends(get_db)
):
    """Resume workflow after user approves or submits modifications for the shopping list."""
    user_id = current_user["id"]
    cursor = await db.execute(
        "SELECT session_id, user_id FROM agent_sessions WHERE session_id = ? AND user_id = ?",
        (session_id, user_id)
    )
    session = await cursor.fetchone()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    app = await get_agent_app()
    thread_id = _get_thread_id(user_id, session_id)
    config = {"configurable": {"thread_id": thread_id}}

    # Check if thread is already finished
    current_state = await app.aget_state(config)
    if not current_state.next:
        stage, _, message = _extract_interrupt_info(current_state)
        return AgentStepResponse(
            session_id=session_id,
            thread_id=thread_id,
            status="COMPLETED",
            stage=stage,
            data=current_state.values,
            message="Workflow has already completed."
        )

    # Resume the interrupt
    resume_payload = {
        "approved": payload.approved,
        "feedback": payload.feedback or ""
    }

    try:
        await app.ainvoke(Command(resume=resume_payload), config=config)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error resuming graph: {str(e)}"
        )

    # Check updated state
    state = await app.aget_state(config)
    stage, interrupt_val, message = _extract_interrupt_info(state)

    if stage == "shopping_list_approval":
        # Modified feedback applied, paused again for user review
        status_str = "SHOPPING_LIST_REVIEW"
        response_data = {
            "shopping_list": state.values.get("shopping_list", []),
            "clarification_question": state.values.get("clarification_question")
        }
    elif stage == "instamart_product_approval":
        # Approved! Instamart products searched, paused at Checkpoint 2
        status_str = "INSTAMART_PRODUCT_REVIEW"
        response_data = {"instamart_products": state.values.get("instamart_products", [])}
    else:
        status_str = stage
        response_data = state.values

    await db.execute(
        "UPDATE agent_sessions SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE session_id = ?",
        (status_str, session_id)
    )
    await db.commit()

    return AgentStepResponse(
        session_id=session_id,
        thread_id=thread_id,
        status="PAUSED_AT_CHECKPOINT" if state.next else "COMPLETED",
        stage=stage,
        data=response_data,
        message=message
    )

@router.post("/sessions/{session_id}/resume-products", response_model=AgentStepResponse)
async def resume_products_approval(
    session_id: str,
    payload: ProductsApprovalRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: aiosqlite.Connection = Depends(get_db)
):
    """Resume workflow after user approves Instamart products: updates cart and pauses at Checkpoint 3 (Order & Payment Approval)."""
    user_id = current_user["id"]
    cursor = await db.execute(
        "SELECT session_id, user_id FROM agent_sessions WHERE session_id = ? AND user_id = ?",
        (session_id, user_id)
    )
    session = await cursor.fetchone()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    app = await get_agent_app()
    thread_id = _get_thread_id(user_id, session_id)
    config = {"configurable": {"thread_id": thread_id}}

    current_state = await app.aget_state(config)
    if not current_state.next:
        stage, _, message = _extract_interrupt_info(current_state)
        return AgentStepResponse(
            session_id=session_id,
            thread_id=thread_id,
            status="COMPLETED",
            stage=stage,
            data=current_state.values,
            message="Workflow has already completed."
        )

    resume_payload = {
        "approved": payload.products_approved
    }

    try:
        await app.ainvoke(Command(resume=resume_payload), config=config)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error executing cart update: {str(e)}"
        )

    state = await app.aget_state(config)
    stage, interrupt_val, message = _extract_interrupt_info(state)

    if stage == "order_placement_approval":
        status_str = "ORDER_PLACEMENT_APPROVAL"
        response_data = {
            "cart_status": state.values.get("cart_status"),
            "cart_result": state.values.get("cart_result"),
            "payment_options": state.values.get("payment_options"),
            "total_estimated_cost": state.values.get("total_estimated_cost")
        }
    else:
        status_str = "CANCELLED"
        response_data = state.values

    await db.execute(
        "UPDATE agent_sessions SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE session_id = ?",
        (status_str, session_id)
    )
    await db.commit()

    return AgentStepResponse(
        session_id=session_id,
        thread_id=thread_id,
        status="PAUSED_AT_CHECKPOINT" if state.next else "COMPLETED",
        stage=stage,
        data=response_data,
        message=message or "Items added to cart! Please review order and authorize payment."
    )

@router.post("/sessions/{session_id}/resume-order", response_model=AgentStepResponse)
async def resume_order_approval(
    session_id: str,
    payload: OrderApprovalRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: aiosqlite.Connection = Depends(get_db)
):
    """Resume workflow after user approves order placement and selects payment method."""
    user_id = current_user["id"]
    cursor = await db.execute(
        "SELECT session_id, user_id FROM agent_sessions WHERE session_id = ? AND user_id = ?",
        (session_id, user_id)
    )
    session = await cursor.fetchone()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    app = await get_agent_app()
    thread_id = _get_thread_id(user_id, session_id)
    config = {"configurable": {"thread_id": thread_id}}

    current_state = await app.aget_state(config)
    if not current_state.next:
        stage, _, message = _extract_interrupt_info(current_state)
        return AgentStepResponse(
            session_id=session_id,
            thread_id=thread_id,
            status="COMPLETED",
            stage=stage,
            data=current_state.values,
            message="Workflow has already completed."
        )

    resume_payload = {
        "approved": payload.approved,
        "payment_method": payload.payment_method,
        "generate_upi_qr": payload.generate_upi_qr,
        "intent_app": payload.intent_app,
        "address_id": payload.address_id
    }

    if payload.address_id:
        await db.execute(
            "UPDATE agent_sessions SET address_id = ? WHERE session_id = ?",
            (payload.address_id, session_id)
        )
        await db.commit()

    try:
        await app.ainvoke(Command(resume=resume_payload), config=config)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error placing order: {str(e)}"
        )

    state = await app.aget_state(config)
    order_status = state.values.get("order_status", "Order placed successfully")
    order_result = state.values.get("order_result")
    bridge_url = extract_bridge_url(order_result) or extract_bridge_url(state.values.get("payment_options"))

    final_status = "COMPLETED" if payload.approved else "CANCELLED"
    await db.execute(
        "UPDATE agent_sessions SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE session_id = ?",
        (final_status, session_id)
    )
    await db.commit()

    return AgentStepResponse(
        session_id=session_id,
        thread_id=thread_id,
        status="COMPLETED",
        stage="ORDER_PLACED" if payload.approved else "ORDER_CANCELLED",
        data={
            "order_status": order_status,
            "order_result": order_result,
            "bridge_url": bridge_url,
            "payment_method": payload.payment_method,
            "cart_result": state.values.get("cart_result")
        },
        message="Instamart order placed successfully!" if payload.approved else "Order placement was cancelled."
    )

@router.get("/sessions", response_model=List[SessionSummary])
async def list_sessions(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: aiosqlite.Connection = Depends(get_db)
):
    """List all shopping assistant sessions for the current user."""
    user_id = current_user["id"]
    cursor = await db.execute(
        """
        SELECT session_id, user_id, query, address_id, status, created_at, updated_at
        FROM agent_sessions
        WHERE user_id = ?
        ORDER BY created_at DESC
        """,
        (user_id,)
    )
    rows = await cursor.fetchall()
    return [
        SessionSummary(
            session_id=row["session_id"],
            user_id=row["user_id"],
            query=row["query"],
            address_id=row["address_id"],
            status=row["status"],
            created_at=str(row["created_at"]),
            updated_at=str(row["updated_at"])
        )
        for row in rows
    ]

@router.get("/sessions/{session_id}")
async def get_session_details(
    session_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: aiosqlite.Connection = Depends(get_db)
):
    """Get the current live state, stage, and values of a specific session."""
    user_id = current_user["id"]
    cursor = await db.execute(
        "SELECT session_id, user_id, query, address_id, status FROM agent_sessions WHERE session_id = ? AND user_id = ?",
        (session_id, user_id)
    )
    session = await cursor.fetchone()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    app = await get_agent_app()
    thread_id = _get_thread_id(user_id, session_id)
    config = {"configurable": {"thread_id": thread_id}}

    state = await app.aget_state(config)
    stage, interrupt_val, message = _extract_interrupt_info(state)

    return {
        "session_id": session_id,
        "thread_id": thread_id,
        "query": session["query"],
        "status": session["status"],
        "stage": stage,
        "interrupt": interrupt_val,
        "values": state.values
    }
