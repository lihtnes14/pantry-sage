# 🌿 Pantry Sage

> **Autonomous Recipe-to-Cart Grocery Assistant**  
> Powered by **LangGraph**, **FastAPI**, **React 18 + Vite 6 + Tailwind CSS v4**, and live **Swiggy Instamart Model Context Protocol (MCP)** integration.

---

## 💡 Overview

**Pantry Sage** turns natural language cooking queries into real, placed, ready-to-pay Swiggy Instamart grocery orders. 

Tell Pantry Sage what dish you want to cook and what you already have at home:
> *"I want to make Chicken Biryani for 5 people. I already have 200 grams of basmati rice and 400 grams of chicken."*

Pantry Sage's autonomous multi-agent state machine reasons through the recipe, calculates scaled ingredient requirements, deducts your home pantry stock, queries real-time Instamart dark-store inventory for brand and pack-size matches, and populates your live Swiggy cart with 3 Human-in-the-Loop (HITL) review guardrails—ending with an instant **Google Pay UPI** payment bridge.

---

## 🏗️ System Architecture

```
                       +---------------------------------------+
                       |   React 18 + Vite + Tailwind v4 UI    |
                       |   - Light & Dark Theme Support        |
                       |   - 5-Stage Interactive Wizard        |
                       |   (http://localhost:8501)             |
                       +-------------------+-------------------+
                                           |
                                           | Bearer JWT & REST API
                                           v
                       +---------------------------------------+
                       |   FastAPI REST Backend                |
                       |   - Hot-reload enabled (--reload)     |
                       |   (http://localhost:8001)             |
                       +-------------------+-------------------+
                                           |
            +------------------------------+-------------------------------+
            |                                                              |
            v                                                              v
+-----------------------+                                      +-----------------------+
| SQLite Persistence    |                                      | LangGraph Workflow    |
| - data/app.db         |                                      | - Checkpointer Engine |
| - data/checkpoints.db |                                      | - Parallel Reasoning  |
+-----------------------+                                      | - 3 HITL Checkpoints  |
                                                               +-----------+-----------+
                                                                           |
                                                                           v
+-----------------------+                                      +-----------------------+
| Swiggy OAuth Bridge   |                                      | Swiggy Instamart MCP  |
| - Node.js Express     | <----------------------------------> | - Live Store Search   |
| - Port 3001           |                                      | - Cart Manipulation   |
+-----------------------+                                      | - UPI bridgeUrl       |
                                                               +-----------------------+
```

---

## ✨ Key Features

- **Multi-Agent Recipe Intelligence**: Parallel LLM agents (`ReasonAgent` & `ExtractAgent`) derive recipe quantities and extract existing home pantry stock with semantic accuracy.
- **Pantry Deduction Engine**: Automatically calculates the exact delta needed, preventing duplicate ingredient purchases.
- **Real-Time Swiggy Instamart MCP**: Queries nearest dark-store inventory, normalizes metric units, and matches optimal brand pack sizes.
- **3-Stage Human-in-the-Loop (HITL) Guardrails**:
  - **Checkpoint 1 (Ingredients)**: Review required quantities; refine using conversational natural language (e.g. *"add 500ml milk, remove tomatoes"*).
  - **Checkpoint 2 (Products)**: Inspect matched Instamart items, prices in ₹, and in-stock availability.
  - **Checkpoint 3 (Cart & Pay)**: Confirm delivery address and choose between **UPI (GPay / QR)** and **Cash on Delivery (COD)**.
- **Instant Google Pay Redirect**: Generates direct `bridgeUrl` links to launch Google Pay / UPI apps with one click.
- **Modern React + Tailwind v4 Interface**: Ultra-fast Vite frontend with persistent **Light / Dark Mode** theme toggling.
- **Multi-User Isolation**: Independent user registration, JWT authentication, and isolated Swiggy sessions.

---

## 🔮 Future Roadmap: Full Voice Assistant Takeover

The upcoming milestone for Pantry Sage is a **hands-free, voice-first autonomous agent** that takes over the entire culinary and shopping lifecycle:

```
                    🗣️ Spoken Recipe Query ("Hey Sage, let's cook Thai Green Curry for 4...")
                                            │
                                            ▼
                    🧠 Voice Agent Reasoning & Pantry Deduction
                                            │
                                            ▼
                    🔊 Spoken Clarification & Review ("You need 200ml coconut milk and galangal. Shall I search Instamart?")
                                            │
                                            ▼
                    🗣️ Voice Confirmation ("Yes, go ahead.")
                                            │
                                            ▼
                    🛒 Autonomous MCP Cart Population & Total Readout ("Cart ready: ₹340. Sending payment link.")
                                            │
                                            ▼
                    📱 Push Notification / Auto-opened Google Pay UPI Intent
```

### Planned Voice Capabilities:
1. **Kitchen-Hands-Free Operation**: Real-time bidirectional voice streaming using WebRTC / WebSocket audio with low-latency Speech-to-Text (STT) and expressive Text-to-Speech (TTS).
2. **Conversational Clarifications**: If a dish query is ambiguous or dietary preferences are unclear, Sage speaks up and asks before proceeding.
3. **Voice Cart Approvals**: Approve or swap brands purely through voice (e.g., *"Use Amul butter instead"*).
4. **Smart Speaker / Mobile App Deployment**: Integrate with smart kitchen displays and mobile background wake-word triggers.

---

## ⚡ Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+ & npm
- Azure OpenAI or OpenAI API Key
- Active Swiggy account

### 1. Configure Environment
Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```

### 2. Install Dependencies
```bash
# Backend & Python tools
uv venv && source .venv/bin/activate
uv pip install -e .

# Frontend
cd frontend && npm install && cd ..

# Swiggy Auth Service
cd swiggy-auth && npm install && cd ..
```

### 3. Launch All Services with One Command
```bash
./run.sh
```

| Service | Local Address | Description |
| :--- | :--- | :--- |
| **Pantry Sage UI** | [http://localhost:8501](http://localhost:8501) | React 18 + Vite + Tailwind v4 (Light/Dark Mode) |
| **FastAPI Backend** | [http://localhost:8001](http://localhost:8001) | REST API & LangGraph runner (Docs at `/docs`) |
| **Swiggy Auth Bridge** | [http://localhost:3001](http://localhost:3001) | Swiggy PKCE OAuth & session manager |

> **Note**: Port `8000` is avoided due to Docker Desktop port binding conflicts on macOS; FastAPI strictly runs on `8001`.

---

## 🧭 Step-by-Step Workflow

1. **Sign In & Sync Swiggy**:
   - Register or log in at `http://localhost:8501`.
   - In the sidebar, click **Step 1: Log in via Swiggy OAuth** (or paste your bearer token), then **Step 2: Sync Swiggy Account**.
   - Your delivery addresses are fetched live and populated in the dropdown.
2. **Step 1: Meal Plan & Pantry**:
   - Describe what you want to cook and what you have at home.
   - Click **Analyze Recipe & Generate Shopping List**.
3. **Step 2: Checkpoint 1 (Ingredients Review)**:
   - Review derived ingredients and missing quantities.
   - Adjust items using the natural language adjustment prompt if desired.
   - Click **Approve & Search Instamart**.
4. **Step 3: Checkpoint 2 (Instamart Inventory Match)**:
   - Review live store matches, pack sizes, and prices in ₹.
   - Click **Confirm & Add Items to Swiggy Cart**.
5. **Step 4: Checkpoint 3 (Cart Review & Payment Method)**:
   - Verify cart subtotal, select delivery address, choose **UPI** or **Cash on Delivery**.
   - Click **Confirm & Place Order**.
6. **Step 5: Order Placed & Payment Redirect**:
   - Click **🚀 Open Google Pay / Complete Payment** to complete the instant UPI transaction.

---

## 📁 Repository Structure

```
pantry-sage/
├── backend/
│   └── app/
│       ├── main.py            # FastAPI app, middleware & CORS
│       ├── config.py          # App settings & environment validation
│       ├── database.py        # SQLite connection & LangGraph checkpointer manager
│       ├── models.py          # Pydantic schemas & response models
│       ├── auth/              # JWT bearer authentication & bcrypt security
│       ├── swiggy/            # Swiggy token manager & MCP client integration
│       └── agent/             # LangGraph state machine, nodes, and execution routes
├── frontend/
│   ├── src/
│   │   ├── components/        # Navbar, Sidebar, StepIndicator, AuthPage, Steps 1-5
│   │   ├── api.js             # API SDK for backend & bridgeUrl parsing
│   │   ├── App.jsx            # Wizard router, session state & dark theme provider
│   │   └── index.css          # Tailwind CSS v4 setup & dark mode variants
│   ├── package.json           # React 18, Vite 6, Tailwind CSS v4, Lucide React
│   └── vite.config.js         # Configured for port 8501
├── swiggy-auth/               # Node.js Express OAuth & PKCE auth service (Port 3001)
├── prompts/                   # Multi-agent system prompts (Markdown)
├── data/                      # Persistent SQLite databases (git-ignored)
├── run.sh                     # Unified application launcher script
├── ARCHITECTURE.md            # Deep system architecture & developer reference
├── LICENSE                    # Open-source license
└── README.md                  # Project documentation
```

---

## ⚖️ Disclaimer

This project is an independent educational and research implementation. It is **not** affiliated with, endorsed by, or sponsored by Swiggy (Bundl Technologies Pvt. Ltd.). All brand names, logos, and trademarks belong to their respective owners.
