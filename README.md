# 🍳 Swiggy AI Chef Assistant

A multi-agent, human-in-the-loop AI grocery shopping assistant powered by **LangGraph**, **FastAPI**, and **Streamlit** with real-time **Swiggy Instamart MCP** integration.

---

## 🏗️ Architecture

```
                      +-----------------------------+
                      |   Streamlit Frontend        |
                      |   (http://localhost:8501)   |
                      +--------------+--------------+
                                     |
                                     | Bearer JWT & REST API
                                     v
                      +-----------------------------+
                      |   FastAPI Backend           |
                      |   (http://localhost:8000)   |
                      +--------------+--------------+
                                     |
           +-------------------------+-------------------------+
           |                                                   |
           v                                                   v
+---------------------+                             +---------------------+
| SQLite Databases    |                             | LangGraph Engine    |
| - data/app.db       |                             | - Checkpointer      |
| - data/checkpoints  |                             | - 4 AI Agents       |
+---------------------+                             | - 2 HITL Interrupts |
                                                    +----------+----------+
                                                               |
                                                               v
                                                    +---------------------+
                                                    | Swiggy Instamart    |
                                                    | Model Context       |
                                                    | Protocol (MCP)      |
                                                    +---------------------+
```

---

## 🚀 Quick Start

### 1. Launch All Services with One Command
```bash
./run.sh
```

This starts:
- **Swiggy Auth Service**: `http://localhost:3001`
- **FastAPI Backend**: `http://localhost:8000` (Docs: `http://localhost:8000/docs`)
- **Streamlit Frontend**: `http://localhost:8501`

---

## 📖 How It Works

### 1. User Registration & Multi-User Isolation
- Create an account or log in.
- Each user has strictly isolated recipe sessions and connects their own personal Swiggy account.

### 2. Connect Swiggy
- In the sidebar, click **⚡ Sync from Local Auth (Port 3001)** to instantly link your local Swiggy session to your account.
- Saved Swiggy delivery addresses are fetched live and available in the dropdown.

### 3. Step 1: Meal Plan & Pantry Input
- Input the dish you want to cook (e.g., *"Chicken Biryani for 5 members"*).
- Specify what ingredients you already have at home (e.g., *"I have 200g basmati rice, 400g chicken"*).
- Click **Analyze Recipe & Generate Shopping List**.

### 4. Step 2: Checkpoint 1 (Review Shopping List)
- Review the missing ingredients and required quantities.
- Optionally provide natural language adjustments (e.g., *"Add 500ml Aavin milk, remove tomatoes"*).
- Click **Approve & Search Instamart**.

### 5. Step 3: Checkpoint 2 (Review Instamart Products)
- The app searches real-time Instamart inventory via MCP, normalizes units, and selects the closest matching pack sizes and brands.
- Review product names, pack sizes, and prices in ₹.
- Click **Approve & Add to Swiggy Cart**.

### 6. Step 4: Direct-to-Cart
- The items are placed directly into your real Swiggy Instamart cart!
- Open your Swiggy mobile app or web app to complete checkout.

---

## 📂 Project Structure

```
agents-industry/
├── backend/
│   └── app/
│       ├── main.py            # FastAPI entry point & CORS
│       ├── config.py          # Environment settings
│       ├── database.py        # SQLite database & checkpointer
│       ├── models.py          # Pydantic schemas
│       ├── auth/              # JWT authentication & bcrypt
│       ├── swiggy/            # Swiggy token manager & MCP client
│       └── agent/             # LangGraph workflow & execution routes
├── frontend/
│   ├── app.py                 # Streamlit UI with 4-step wizard
│   └── api_client.py          # Backend HTTP client
├── prompts/                   # Agent system prompts (.md)
├── notebooks/                 # Original prototype notebooks
├── data/                      # Persistent SQLite databases
├── swiggy-auth/               # Swiggy PKCE OAuth service (Port 3001)
├── run.sh                     # Unified application launcher
└── pyproject.toml             # Python dependencies
```
