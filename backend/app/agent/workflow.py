import os
import re
import json
import asyncio
from typing import Dict, Any, List, Optional
from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from langgraph.graph import StateGraph, START, END
from langgraph.types import interrupt
from langgraph.checkpoint.base import BaseCheckpointSaver

from backend.app.config import settings
from backend.app.agent.state import SwiggyState
from backend.app.agent.utils import (
    to_base_quantity,
    parse_quantity,
    parse_search_result,
    update_shopping_list,
    invoke_with_retry
)
from backend.app.swiggy.client import get_mcp_client_for_token

# ==========================================
# Initialize LLM & Load Prompts
# ==========================================

llm = ChatOpenAI(
    model="gpt-5-mini",
    api_key=settings.OPENAI_API_KEY,
    base_url=settings.OPENAI_BASE_URL,
    temperature=0.2
)

def _read_prompt(filename: str) -> str:
    prompt_path = settings.PROMPTS_DIR / filename
    if not prompt_path.exists():
        raise FileNotFoundError(f"Prompt file not found: {prompt_path}")
    with open(prompt_path, "r", encoding="utf-8") as f:
        return f.read()

reason_agent = create_agent(
    model=llm,
    system_prompt=_read_prompt("reason_agent_prompt.md")
)

extract_agent = create_agent(
    model=llm,
    system_prompt=_read_prompt("extract_agent_prompt.md")
)

ingredient_agent = create_agent(
    model=llm,
    system_prompt=_read_prompt("ingredient_agent_prompt.md")
)

extract_updates = create_agent(
    model=llm,
    system_prompt="""
You are a shopping-list feedback parser.
Your task is to understand human feedback and convert it into structured JSON updates.

Supported actions:
1. SET_QUANTITY
2. REMOVE
3. ADD
4. REPLACE

Rules:
- Only modify ingredients explicitly mentioned by the user.
- Never modify other ingredients.
- Do not infer changes.
- For ADD or SET_QUANTITY, if quantity or unit is not explicitly mentioned by the user, default quantity to 1 and unit to "piece" or "pack".
- If the requested modification is completely ambiguous, flag it for clarification.
- Return JSON only.

Output format:
{
    "updates": [
        {
            "ingredient": "Chicken (bone-in or pieces)",
            "action": "SET_QUANTITY",
            "quantity": 500,
            "unit": "grams"
        },
        {
            "ingredient": "Tomatoes",
            "action": "REMOVE"
        }
    ],
    "requires_clarification": false,
    "clarification_question": null
}
"""
)

# ==========================================
# Graph Nodes
# ==========================================

async def reason_node(state: SwiggyState) -> Dict[str, Any]:
    response = await reason_agent.ainvoke({
        "messages": [{"role": "user", "content": state["user_query"]}]
    })
    return {"reason_result": response["messages"][-1].content}

async def extract_node(state: SwiggyState) -> Dict[str, Any]:
    response = await extract_agent.ainvoke({
        "messages": [{"role": "user", "content": state["user_query"]}]
    })
    return {"extract_result": response["messages"][-1].content}

async def ingredient_node(state: SwiggyState) -> Dict[str, Any]:
    ingredient_input = f"""
    Reason Agent Output:
    {state.get("reason_result", "")}

    Extract Agent Output:
    {state.get("extract_result", "")}

    Prepare the complete ingredient list with required quantities.
    Account for ingredients already available with the user.
    Calculate only additional quantities required.
    """
    response = await ingredient_agent.ainvoke({
        "messages": [{"role": "user", "content": ingredient_input}]
    })
    ingredient_result = json.loads(response["messages"][-1].content)
    return {
        "ingredient_result": ingredient_result,
        "shopping_list": ingredient_result.get("shopping_list", [])
    }

def human_approval_node(state: SwiggyState) -> Dict[str, Any]:
    clarification = state.get("clarification_question")
    decision = interrupt({
        "stage": "shopping_list_approval",
        "message": clarification or "Please review your shopping list.",
        "shopping_list": state.get("shopping_list", []),
        "clarification_question": clarification
    })

    if decision.get("approved"):
        return {"approved": True, "clarification_question": None}

    return {
        "approved": False,
        "human_feedback": decision.get("feedback", ""),
        "clarification_question": None
    }

def approval_router(state: SwiggyState) -> str:
    if state.get("approved"):
        return "instamart"
    return "update_list"

async def update_list_node(state: SwiggyState) -> Dict[str, Any]:
    response = await extract_updates.ainvoke({
        "messages": [{
            "role": "user",
            "content": f"""
            Current shopping list:
            {json.dumps(state.get("shopping_list", []), indent=2)}

            Human feedback:
            {state.get("human_feedback", "")}

            Convert the feedback into the required updates.
            Do not return an empty updates list if the feedback contains valid modifications.
            """
        }]
    })

    raw_output = response["messages"][-1].content
    cleaned = raw_output.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)

    try:
        updates_data = json.loads(cleaned)
    except Exception:
        updates_data = {"updates": [], "requires_clarification": False, "clarification_question": None}

    # Instead of raising ValueError and crashing FastAPI with 500, return clarification to user!
    if updates_data.get("requires_clarification"):
        return {
            "shopping_list": state.get("shopping_list", []),
            "approved": False,
            "human_feedback": "",
            "clarification_question": updates_data.get("clarification_question")
        }

    updates = updates_data.get("updates", [])
    if updates:
        updated_list = update_shopping_list(
            state.get("shopping_list", []),
            updates
        )
    else:
        updated_list = state.get("shopping_list", [])

    return {
        "shopping_list": updated_list,
        "approved": False,
        "human_feedback": "",
        "clarification_question": None
    }

async def instamart_node(state: SwiggyState) -> Dict[str, Any]:
    shopping_list = state.get("shopping_list", [])
    access_token = state.get("swiggy_access_token")
    if not access_token:
        raise ValueError("Swiggy access token is missing in state.")

    mcp_client = get_mcp_client_for_token(access_token)
    tools = await mcp_client.get_tools()
    tools_by_name = {t.name: t for t in tools}

    if "search_products" not in tools_by_name:
        raise ValueError("search_products tool not available in Swiggy MCP client")

    search_tool = tools_by_name["search_products"]
    selected_products = []

    for ingredient in shopping_list:
        ingredient_name = ingredient.get("name", "")
        required_quantity = float(ingredient.get("quantity", 1))
        unit = ingredient.get("unit", "piece")

        try:
            required_dimension, required_base_quantity = to_base_quantity(
                required_quantity,
                unit
            )

            # Clean search query: if "Khoya (mawa)" use clean query
            clean_search_query = re.sub(r"\(.*?\)", "", ingredient_name).strip() or ingredient_name
            search_args: Dict[str, Any] = {"query": clean_search_query}

            if state.get("addressId"):
                search_args["addressId"] = state["addressId"]
            elif state.get("latitude") is not None and state.get("longitude") is not None:
                search_args["latitude"] = state["latitude"]
                search_args["longitude"] = state["longitude"]
            else:
                raise ValueError("Missing location info. Provide addressId or coordinates.")

            # Search Instamart with retry
            raw_result = await invoke_with_retry(search_tool, search_args, max_retries=5)
            search_data = parse_search_result(raw_result)
            products = search_data.get("products", [])

            candidates = []
            for product in products:
                for variant in product.get("variations", []):
                    if not variant.get("isInStockAndAvailable"):
                        continue

                    quantity_description = variant.get("quantityDescription")
                    parsed_qty = parse_quantity(quantity_description)
                    if parsed_qty is None:
                        continue

                    available_dim, available_base_qty = parsed_qty
                    if available_dim != required_dimension:
                        continue

                    if available_base_qty >= required_base_quantity:
                        candidates.append({
                            "product_name": product.get("displayName"),
                            "brand": product.get("brand"),
                            "quantity": quantity_description,
                            "quantity_value": available_base_qty,
                            "price": variant.get("price", {}).get("offerPrice"),
                            "spinId": variant.get("spinId"),
                            "skuId": variant.get("skuId")
                        })

            selected = min(candidates, key=lambda x: x["quantity_value"]) if candidates else None

            selected_products.append({
                "ingredient": ingredient_name,
                "required_quantity": f"{required_quantity} {unit}",
                "selected_product": selected
            })

        except Exception as e:
            # If any individual ingredient fails search or parsing, record as not found instead of crashing
            print(f"[INSTAMART_NODE] Error searching for '{ingredient_name}': {type(e).__name__}: {e}")
            selected_products.append({
                "ingredient": ingredient_name,
                "required_quantity": f"{required_quantity} {unit}",
                "selected_product": None
            })

        await asyncio.sleep(1.2)

    # Calculate total estimated cost of all matched products
    total_cost = sum(
        float(p.get("selected_product", {}).get("price", 0))
        for p in selected_products
        if p.get("selected_product") and p.get("selected_product", {}).get("price") is not None
    )

    return {
        "instamart_products": selected_products,
        "total_estimated_cost": total_cost
    }

def instamart_approval_node(state: SwiggyState) -> Dict[str, Any]:
    decision = interrupt({
        "stage": "instamart_product_approval",
        "message": "Please review the Instamart product recommendations.",
        "products": state.get("instamart_products", []),
        "total_estimated_cost": state.get("total_estimated_cost", 0.0)
    })

    return {
        "products_approved": decision.get("approved", False)
    }

def products_approval_router(state: SwiggyState) -> str:
    if state.get("products_approved", False):
        return "add_to_cart"
    return "end"

async def add_to_cart_node(state: SwiggyState) -> Dict[str, Any]:
    if not state.get("products_approved", False):
        return {
            "cart_status": "Products were not approved. Nothing added.",
            "cart_result": None,
            "payment_options": None
        }

    access_token = state.get("swiggy_access_token")
    mcp_client = get_mcp_client_for_token(access_token)
    tools = await mcp_client.get_tools()
    tools_by_name = {t.name: t for t in tools}

    update_cart_tool = tools_by_name.get("update_cart")
    get_cart_tool = tools_by_name.get("get_cart")
    get_payment_options_tool = tools_by_name.get("get_payment_options")

    approved_products = state.get("instamart_products", [])
    items = []

    for product in approved_products:
        selected = product.get("selected_product")
        if not selected or not selected.get("spinId"):
            continue

        items.append({
            "spinId": selected["spinId"],
            "skuId": selected["skuId"],
            "quantity": 1
        })

    if not items:
        return {
            "cart_status": "No valid products to add.",
            "cart_result": None,
            "payment_options": None
        }

    cart_args: Dict[str, Any] = {"items": items}
    if state.get("addressId"):
        cart_args["selectedAddressId"] = state["addressId"]
    elif state.get("latitude") is not None and state.get("longitude") is not None:
        cart_args["latitude"] = state["latitude"]
        cart_args["longitude"] = state["longitude"]
    else:
        raise ValueError("Missing addressId or guest coordinates.")

    if update_cart_tool:
        await update_cart_tool.ainvoke(cart_args)

    cart_result = None
    if get_cart_tool:
        cart_result = await get_cart_tool.ainvoke({})

    # Fetch live payment options for cart
    payment_options = None
    if get_payment_options_tool:
        try:
            payment_options = await get_payment_options_tool.ainvoke({})
        except Exception:
            payment_options = None

    return {
        "cart_status": "Cart update completed successfully.",
        "cart_result": cart_result,
        "payment_options": payment_options
    }

def order_approval_node(state: SwiggyState) -> Dict[str, Any]:
    """Third HITL Checkpoint: Review verified cart & authorize order placement."""
    decision = interrupt({
        "stage": "order_placement_approval",
        "message": "Please review your cart, bill summary, and choose payment method to place order.",
        "cart": state.get("cart_result"),
        "payment_options": state.get("payment_options"),
        "total_cost": state.get("total_estimated_cost"),
        "address_id": state.get("addressId")
    })

    updates = {
        "order_approved": decision.get("approved", False),
        "payment_method": decision.get("payment_method", "UPI"),
        "generate_upi_qr": decision.get("generate_upi_qr", True),
        "intent_app": decision.get("intent_app")
    }

    if decision.get("address_id"):
        updates["addressId"] = decision["address_id"]

    return updates

def order_approval_router(state: SwiggyState) -> str:
    if state.get("order_approved", False):
        return "place_order"
    return "end"

async def place_order_node(state: SwiggyState) -> Dict[str, Any]:
    """Places the Instamart order with the user's selected payment method."""
    if not state.get("order_approved", False):
        return {
            "order_status": "Order placement was cancelled by user.",
            "order_result": None
        }

    access_token = state.get("swiggy_access_token")
    mcp_client = get_mcp_client_for_token(access_token)
    tools = await mcp_client.get_tools()
    tools_by_name = {t.name: t for t in tools}

    if "checkout" not in tools_by_name:
        raise ValueError("checkout tool not available in Swiggy MCP client")

    checkout_tool = tools_by_name["checkout"]
    payment_method = state.get("payment_method", "UPI")

    checkout_args: Dict[str, Any] = {
        "paymentMethod": payment_method
    }

    if state.get("addressId"):
        checkout_args["addressId"] = state["addressId"]

    if payment_method == "UPI":
        if state.get("intent_app"):
            checkout_args["intentApp"] = state["intent_app"]
        elif state.get("generate_upi_qr", True):
            checkout_args["generateUPIQR"] = True

    try:
        order_result = await checkout_tool.ainvoke(checkout_args)
        return {
            "order_status": "Instamart order placed successfully",
            "order_result": order_result
        }
    except Exception as e:
        return {
            "order_status": f"Checkout failed: {str(e)}",
            "order_result": None
        }

# ==========================================
# Graph Assembly
# ==========================================

def create_shopping_graph(checkpointer: Optional[BaseCheckpointSaver] = None):
    """Build and compile the multi-agent shopping workflow."""
    workflow = StateGraph(SwiggyState)

    # Register nodes
    workflow.add_node("reason", reason_node)
    workflow.add_node("extract", extract_node)
    workflow.add_node("ingredient", ingredient_node)
    workflow.add_node("human_approval", human_approval_node)
    workflow.add_node("update_list", update_list_node)
    workflow.add_node("instamart", instamart_node)
    workflow.add_node("instamart_approval", instamart_approval_node)
    workflow.add_node("add_to_cart", add_to_cart_node)
    workflow.add_node("order_approval", order_approval_node)
    workflow.add_node("place_order", place_order_node)

    # Parallel reasoning & extraction
    workflow.add_edge(START, "reason")
    workflow.add_edge(START, "extract")
    workflow.add_edge(["reason", "extract"], "ingredient")

    # First HITL: Shopping list approval
    workflow.add_edge("ingredient", "human_approval")
    workflow.add_conditional_edges(
        "human_approval",
        approval_router,
        {
            "instamart": "instamart",
            "update_list": "update_list"
        }
    )
    workflow.add_edge("update_list", "human_approval")

    # Second HITL: Instamart products approval
    workflow.add_edge("instamart", "instamart_approval")
    workflow.add_conditional_edges(
        "instamart_approval",
        products_approval_router,
        {
            "add_to_cart": "add_to_cart",
            "end": END
        }
    )

    # Third HITL: Cart verification & Order placement approval
    workflow.add_edge("add_to_cart", "order_approval")
    workflow.add_conditional_edges(
        "order_approval",
        order_approval_router,
        {
            "place_order": "place_order",
            "end": END
        }
    )
    workflow.add_edge("place_order", END)

    return workflow.compile(checkpointer=checkpointer)
