# Pantry Sage — System Architecture & Implementation Reference

> **Purpose of this Document**:  
> This file is a complete, authoritative reference of the system architecture, code structure, data contracts, and operational state. If this project is handed over to another coding agent or engineer, this document provides everything required to understand, debug, maintain, and extend the system from the exact point of current completion without needing prior conversation context.

---

## 1. Executive Summary & Intent

**Pantry Sage** transforms natural language recipe queries (e.g. *"I want to make Chicken Biryani for 5 people, I already have 200g basmati rice"*) into placed, ready-to-pay Swiggy Instamart grocery orders.

Originally developed as an experimental Jupyter notebook (`thethree.ipynb`), the application has been productionized into a multi-user, multi-tenant web application comprising:
1. **Frontend**: React 18 + Vite 6 + Tailwind CSS v4 interactive wizard (`localhost:8501`) featuring both **Light and Dark theme** modes, theme persistence, and zero-reload responsiveness.
2. **Backend**: FastAPI RESTful service (`localhost:8001`) with hot reloading (`--reload`).
3. **Auth Service**: Node.js Express OAuth bridge (`localhost:3001`).
4. **Agent Orchestration**: LangGraph state machine with **3 Human-in-the-Loop (HITL) checkpoints**.
5. **Tool Execution**: Swiggy Instamart Model Context Protocol (MCP) server integration for catalog searching, real-time cart manipulation, and UPI checkout via `bridgeUrl`.

---

## 2. System Topology & Network Ports

| Service | Technology | Port | Directory / Entrypoint | Responsibility |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend UI** | React + Vite | `8501` | [`frontend/`](file:///Users/senthilvelaapalani/OG%20Dev/agents-industry/frontend/) | 5-stage responsive React wizard, live HITL reviews, GPay button |
| **API Backend** | FastAPI / Uvicorn | `8001` | [`backend/app/main.py`](file:///Users/senthilvelaapalani/OG%20Dev/agents-industry/backend/app/main.py) | Authentication, session persistence, LangGraph execution |
| **Swiggy Auth** | Node.js / Express | `3001` | [`swiggy-auth/src/index.js`](file:///Users/senthilvelaapalani/OG%20Dev/agents-industry/swiggy-auth/src/index.js) | Handles Swiggy OTP flow; persists tokens to `.tokens.json` |
| **Instamart MCP** | Python MCP Tool | *In-process* | Instantiated via `langchain_mcp_adapters` | Calls Swiggy MCP tools (`instamart_search_and_extract`, etc.) |
| **Persistence** | SQLite (`aiosqlite`) | *Local File* | `data/app.db`, `data/checkpoints.db` | Users, sessions, tokens, and LangGraph checkpoints |

> [!IMPORTANT]
> **Port 8000 Conflict**: Port `8000` is reserved/bound by Docker Desktop on macOS. FastAPI **must run on port `8001`**. Both `run.sh`, `.env`, and `frontend/api_client.py` are strictly configured for `http://localhost:8001`.

---

## 3. System Architecture Diagram

```mermaid
flowchart TD
    subgraph UI_Layer["Frontend Layer (Port 8501)"]
        UI["Streamlit App<br/>(frontend/app.py)"]
        Client["API Client SDK<br/>(frontend/api_client.py)"]
        UI <--> Client
    end

    subgraph Auth_Bridge["Swiggy Auth Bridge (Port 3001)"]
        NodeAuth["Node.js Auth Service<br/>(swiggy-auth/)"]
        TokenFile[("Token File<br/>.tokens.json")]
        NodeAuth <--> TokenFile
    end

    subgraph Backend_Layer["FastAPI Backend (Port 8001)"]
        RouterAuth["Auth Routes (/auth)<br/>JWT, Bcrypt, Session Guard"]
        RouterSwiggy["Swiggy Routes (/swiggy)<br/>Sync Token & User Addresses"]
        RouterAgent["Agent Routes (/agent)<br/>Start, Resume, History"]
        
        Client <--> RouterAuth
        Client <--> RouterSwiggy
        Client <--> RouterAgent
        RouterSwiggy <--> NodeAuth
    end

    subgraph Storage_Layer["Storage Layer (data/)"]
        AppDB[("SQLite: app.db<br/>users, swiggy_tokens, agent_sessions")]
        CheckDB[("SQLite: checkpoints.db<br/>AsyncSqliteSaver threads")]
        RouterAuth <--> AppDB
        RouterSwiggy <--> AppDB
        RouterAgent <--> AppDB
        RouterAgent <--> CheckDB
    end

    subgraph Agent_Engine["LangGraph State Machine Engine"]
        direction TB
        StartNode(["START"]) --> Fork["Parallel Reasoning & Extraction"]
        Fork --> NodeReason["reason_node<br/>Dish & Serving Calculations"]
        Fork --> NodeExtract["extract_node<br/>Extract Available Pantry Items"]
        NodeReason & NodeExtract --> NodeIng["ingredient_node<br/>Calculate Net Required Items"]

        NodeIng --> HITL1{{"🛑 Checkpoint #1<br/>Shopping List Review"}}
        HITL1 -- "Feedback / Adjust" --> NodeUpdate["update_list_node"]
        NodeUpdate --> HITL1
        HITL1 -- "Approved" --> NodeInstamart["instamart_node<br/>Catalog Search & Pricing"]

        NodeInstamart --> HITL2{{"🛑 Checkpoint #2<br/>Products & Cost Review"}}
        HITL2 -- "Rejected" --> EndNode(["END"])
        HITL2 -- "Approved" --> NodeCart["add_to_cart_node<br/>Update Live Swiggy Cart"]

        NodeCart --> HITL3{{"🛑 Checkpoint #3<br/>Cart Verification & Payment Approval"}}
        HITL3 -- "Rejected" --> EndNode
        HITL3 -- "Approved (UPI/Cash)" --> NodePlace["place_order_node<br/>Swiggy Checkout Tool"]
        NodePlace --> EndNode
    end

    subgraph External_Services["External Services"]
        OpenAI["OpenAI API (gpt-4o-mini)"]
        SwiggyMCP["Swiggy Instamart MCP API"]
        PaymentGateway["Google Pay / UPI (bridgeUrl)"]

        NodeReason & NodeExtract & NodeIng & NodeUpdate --> OpenAI
        NodeInstamart & NodeCart & NodePlace --> SwiggyMCP
        NodePlace --> PaymentGateway
    end

    RouterAgent <--> Agent_Engine
```

---

## 4. Directory & File Manifest

```text
agents-industry/
├── .env                              # Environment configuration (API keys, ports)
├── run.sh                            # Master launcher for all 3 processes
├── ARCHITECTURE.md                   # This specification file
├── data/                             # SQLite persistent databases
│   ├── app.db                        # Relational app data (users, sessions, tokens)
│   └── checkpoints.db                # LangGraph checkpoint blobs
├── prompts/                          # LLM system prompts (preserved from notebook)
│   ├── reason.md                     # Recipe planning and scaling prompt
│   ├── extract.md                    # Pantry inventory extraction prompt
│   ├── ingredient.md                 # Net required ingredient calculator prompt
│   └── updates.md                    # Natural language feedback modification prompt
├── backend/
│   └── app/
│       ├── __init__.py
│       ├── main.py                   # FastAPI app creation, CORS, router mounts
│       ├── config.py                 # Pydantic BaseSettings (app keys, ports)
│       ├── database.py               # SQLite schema setup & CheckpointerManager
│       ├── models.py                 # Pydantic schemas for requests/responses
│       ├── auth/
│       │   ├── __init__.py
│       │   ├── security.py           # Bcrypt password hashing & JWT encoding/decoding
│       │   └── routes.py             # /auth/register, /auth/login, /auth/me
│       ├── swiggy/
│       │   ├── __init__.py
│       │   ├── client.py             # HTTP client communicating with Swiggy auth service
│       │   └── routes.py             # /swiggy/sync-local, /swiggy/status, /swiggy/addresses
│       └── agent/
│           ├── __init__.py
│           ├── state.py              # SwiggyState TypedDict definition
│           ├── utils.py              # Unit conversions, MCP JSON parsing, bridgeUrl extraction
│           ├── workflow.py           # LangGraph compilation, nodes, routers, MCP tools
│           └── routes.py             # /agent/start, /agent/sessions, /resume-* endpoints
├── frontend/
│   ├── app.py                        # Streamlit 5-step UI application
│   ├── api_client.py                 # REST client for backend API
│   └── components/                   # UI helper utilities
└── swiggy-auth/                      # Node.js service for Swiggy OTP auth
    ├── package.json
    ├── .tokens.json                  # Disk persistence for Swiggy session token
    └── src/
        ├── index.js                  # Express server on port 3001
        └── token-manager.js          # Token reading/writing logic
```

---

## 5. Multi-User Authentication & Data Isolation

### User Isolation Model
1. **User Accounts**: Registered via `POST /auth/register` with email and password. Passwords hashed using `bcrypt`.
2. **JWT Authentication**: Login via `POST /auth/login` returns a signed HS256 JWT bearer token containing `sub` (User ID). Every subsequent request requires `Authorization: Bearer <token>`.
3. **Swiggy Token Isolation**: Stored in `swiggy_tokens` table keyed by `user_id`. Each user links their own Swiggy account or syncs from the local Node service.
4. **LangGraph Thread Isolation**: Thread IDs in `data/checkpoints.db` are scoped per user and session:
   $$\text{thread\_id} = \text{user\_\{user\_id\}:session\_\{session\_id\}}$$
   No user can read, query, or resume another user's LangGraph checkpoint thread.

---

## 6. LangGraph State Machine Specification

### `SwiggyState` Contract ([`backend/app/agent/state.py`](file:///Users/senthilvelaapalani/OG%20Dev/agents-industry/backend/app/agent/state.py))

```python
class SwiggyState(TypedDict, total=False):
    # Initial Session Context
    user_query: str
    swiggy_access_token: str
    addressId: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]

    # Stage 1: Recipe Reasoning & Pantry Extraction
    reason_result: str
    extract_result: str
    ingredient_result: Dict[str, Any]
    shopping_list: List[Dict[str, Any]]

    # Stage 2: Checkpoint #1 (Shopping List Review)
    approved: bool
    human_feedback: str
    clarification_question: Optional[str]

    # Stage 3: Instamart Search & Checkpoint #2
    instamart_products: List[Dict[str, Any]]
    total_estimated_cost: float
    products_approved: bool

    # Stage 4: Cart Population & Checkpoint #3
    cart_status: str
    cart_result: Any
    payment_options: Any
    order_approved: bool

    # Stage 5: Final Order Checkout & Payment Bridge
    payment_method: str              # "UPI" or "Cash"
    generate_upi_qr: bool            # True for UPI QR flow
    intent_app: Optional[str]
    order_status: str
    order_result: Any
    bridge_url: Optional[str]
```

### Detailed Node Workflow & Routing Logic

```
   [START]
      │
   ┌──┴──┐
   │     │
   ▼     ▼
[reason] [extract]       (Parallel execution using GPT-4o-mini)
   │     │
   └──┬──┘
      ▼
 [ingredient]            (Calculates net required items: Recipe - Pantry)
      │
      ▼
[human_approval] <──┐   🛑 CHECKPOINT #1: Interrupt with {stage: "shopping_list_approval"}
      │             │
      ├─ approved == False ──> [update_list] ──┘ (Applies NLP feedback; returns clarification if needed)
      │
      └─ approved == True
            │
            ▼
       [instamart]       (Searches Swiggy MCP for in-stock pack sizes, computes total_estimated_cost)
            │
            ▼
   [instamart_approval]  🛑 CHECKPOINT #2: Interrupt with {stage: "instamart_product_approval"}
            │
            ├─ products_approved == False ──> [END]
            │
            └─ products_approved == True
                  │
                  ▼
            [add_to_cart]  (MCP: update_cart -> get_cart -> get_payment_options)
                  │
                  ▼
           [order_approval] 🛑 CHECKPOINT #3: Interrupt with {stage: "order_placement_approval"}
                  │
                  ├─ order_approved == False ──> [END]
                  │
                  └─ order_approved == True
                        │
                        ▼
                  [place_order] (MCP: checkout(paymentMethod="UPI", generateUPIQR=True, addressId))
                        │
                        ▼
                      [END]     (Yields bridgeUrl for Google Pay redirect)
```

---

## 7. Swiggy Instamart MCP Tool Integrations

The backend uses `langchain_mcp_adapters.tools.load_mcp_tools` connecting to the local Swiggy MCP server:

### 1. Catalog Search: `instamart_search_and_extract`
- **Arguments**: `{"query": str, "store_id": Optional[str]}`
- **Response Format**: Returns a list of text blocks where `block[0]` contains instruction context and `block[1]` contains serialized product JSON. Handled by `parse_search_result()` in [`backend/app/agent/utils.py`](file:///Users/senthilvelaapalani/OG%20Dev/agents-industry/backend/app/agent/utils.py).
- **Match Criteria**: Identifies in-stock product items with exact pack size matching and cost aggregation.

### 2. Cart Population: `update_cart` & `get_cart`
- **Arguments**: `{"items": [{"itemId": str, "quantity": int}]}`
- **Follow-up**: Automatically calls `get_cart` to extract total cart bill, taxes, and handling fees.

### 3. Payment Options: `get_payment_options`
- **Arguments**: None (reads current cart context).
- **Output**: Returns available payment instruments including UPI QR, GPay Intent, Net Banking, and COD.

### 4. Order Placement: `checkout`
- **Arguments**:
  ```python
  {
      "paymentMethod": "UPI",         # or "Cash" for Cash on Delivery
      "generateUPIQR": True,
      "addressId": address_id
  }
  ```
- **Output & Payment Bridge**: Returns:
  ```json
  {
    "orderId": "253894038926149",
    "paasId": "277999638000581",
    "status": "PENDING_PAYMENT",
    "cartTotal": 475,
    "bridgeUrl": "https://mcp.swiggy.com/deeplink-redirect?link=..."
  }
  ```
- Handled by `extract_bridge_url()`, which recursively discovers `bridgeUrl` or payment redirect links to open Google Pay directly.

---

## 8. Frontend 5-Stage React Wizard (`frontend/src/`)

1. **Step 1: Meal & Pantry Input (`Step1Input.jsx`)**:
   - Recipe description text area with one-click sample loader.
   - Guarded submission button (disabled if empty or if Swiggy is not linked).
2. **Step 2: Shopping List Review (HITL #1) (`Step2Ingredients.jsx`)**:
   - Clean tabular view of required ingredients, quantities, and units.
   - Natural language modification box (e.g., *"add 500ml milk, remove sugar"*).
   - Graceful display of AI clarification questions without server errors.
3. **Step 3: Instamart Products Review (HITL #2) (`Step3Products.jsx`)**:
   - Matched Instamart product cards with brand, pack size, and unit price.
   - **Prominent Total Estimated Cost metric card**.
4. **Step 4: Cart Review & Payment (HITL #3) (`Step4CartReview.jsx`)**:
   - Live verified Swiggy cart summary.
   - Dedicated delivery address selector dropdown.
   - Payment method selector (`UPI (Google Pay / PhonePe QR)` vs. `Cash on Delivery`).
   - "Confirm & Place Order" action.
5. **Step 5: Order Placed & Payment Redirect (`Step5OrderDone.jsx`)**:
   - Order confirmation badge, Order ID, and Delivery Address.
   - **Gradient Callout with "🚀 Open Google Pay / Complete Payment"** linking directly to `bridgeUrl`.

---

## 9. Critical Lessons, Gotchas & Implemented Fixes

| Issue | Cause | Solution Implemented |
| :--- | :--- | :--- |
| **Port 8000 404/Connection Refused** | Docker Desktop on macOS binds port 8000. | Moved backend permanently to **Port 8001** across all configs. |
| **Token loss on restart** | Swiggy Auth Service only kept tokens in memory. | Added disk persistence to `swiggy-auth/.tokens.json`. |
| **Pydantic `email-validator` error** | Library not installed in venv. | Replaced `EmailStr` with `pattern=EMAIL_REGEX` in `models.py`. |
| **`ValueError: Unsupported unit: pods`** | Discrete recipe units not mapped in unit converter. | Extended `to_base_quantity` in `utils.py` with fallback to `"count"`. |
| **500 Error on Feedback Clarification** | `update_list_node` had `raise ValueError(...)` from notebook. | Removed `raise ValueError`; sets `clarification_question` in state and returns to approval node. |
| **500 Error Resuming Completed Thread** | Calling `resume` on finished LangGraph graph crashes. | Added `if not current_state.next:` check in all resume endpoints in `routes.py`. |
| **Address Selection Disconnected at Checkout** | `resume_order` didn't pass `address_id`, so changes made after session start were ignored. | Added `address_id` to `OrderApprovalRequest`, updated LangGraph state in `order_approval_node`, and added confirmed address picker to Step 4 UI. |
| **All Instamart Products Showing Out of Stock** | `import re` was missing in `workflow.py`, causing `re.sub(...)` in `instamart_node` to throw `NameError: name 're' is not defined` for every single ingredient, which was silently caught by the search exception handler and treated as `None` (Out of stock). | Added `import re` to `workflow.py` and added explicit error logging to prevent silent failures. |
| **KeyError: 'quantity' on Shopping List Feedback** | In `update_shopping_list`, modifying items via feedback (e.g. `"add milkymist cheese"`) assumed `"quantity"` and `"unit"` were always returned by the LLM, throwing `KeyError: 'quantity'` when omitted. | Added `.get(...)` with safe defaults (`quantity=1.0`, `unit="piece"`) in `utils.py` and strengthened prompt instructions in `workflow.py`. |

---

## 10. Operational Runbook

### To Start All Services Simultaneously:
```bash
./run.sh
```

### To Start Services Individually (for debugging):
```bash
# Terminal 1: Swiggy Node Auth Service
cd swiggy-auth && npm start

# Terminal 2: FastAPI Backend
source .venv/bin/activate
uvicorn backend.app.main:app --host 0.0.0.0 --port 8001 --reload

# Terminal 3: Streamlit Frontend
source .venv/bin/activate
streamlit run frontend/app.py --server.port 8501
```

### Environment Variables ([`.env`](file:///Users/senthilvelaapalani/OG%20Dev/agents-industry/.env))
```env
OPENAI_API_KEY=sk-proj-...
SWIGGY_CLIENT_ID=...
SWIGGY_CLIENT_SECRET=...
SWIGGY_AUTH_SERVICE_URL=http://localhost:3001
BACKEND_PORT=8001
JWT_SECRET=supersecret-swiggy-agent-key-2026
APP_DEBUG=True
```

---

## 11. Extension Points & Next Features

1. **Auto-Polling Payment Status**:
   - Swiggy MCP provides `check_payment_status(paasId, orderId)` and `confirm_order(orderId, paasId)`.
   - Implement background polling in Step 5 until payment status transitions from `PENDING_PAYMENT` to `SUCCESS`.
2. **Multi-Store Fallback**:
   - If an item in Step 3 is out of stock, add retry with alternative search terms or suggest close substitutes.
3. **Cart Item Deletion**:
   - Allow deselecting specific product cards in Step 3 before pushing to cart in Step 4.
