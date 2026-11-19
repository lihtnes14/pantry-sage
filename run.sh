#!/usr/bin/env bash
set -e

# ========================================================
# Pantry Sage - Autonomous Recipe-to-Cart Grocery Assistant
# ========================================================

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_ROOT"

echo "=========================================================="
echo "🌿 Starting Pantry Sage Assistant"
echo "=========================================================="

# 1. Activate Virtual Environment
if [ -d ".venv" ]; then
    source .venv/bin/activate
elif [ -d "venv" ]; then
    source venv/bin/activate
else
    echo "❌ Error: Virtual environment not found (.venv or venv)."
    exit 1
fi

# Ensure data directory exists
mkdir -p data

# 2. Check & Start Swiggy Auth Service (Node.js on Port 3001)
if lsof -Pi :3001 -sTCP:LISTEN -t >/dev/null ; then
    echo "✅ Swiggy Auth Service is already running on port 3001."
else
    if [ -d "swiggy-auth" ]; then
        echo "🚀 Starting Swiggy Auth Service on port 3001..."
        (cd swiggy-auth && npm start) &
        AUTH_PID=$!
        sleep 2
    else
        echo "⚠️ Note: swiggy-auth directory not found. Skipping auth service."
    fi
fi

# 3. Start FastAPI Backend (Port 8001)
echo "🚀 Starting FastAPI Backend on http://localhost:8001..."
export BACKEND_API_URL="http://localhost:8001"
uvicorn backend.app.main:app --host 0.0.0.0 --port 8001 --reload &
BACKEND_PID=$!

sleep 2

# 4. Start React Frontend (Vite on Port 8501)
echo "🚀 Starting React Frontend on http://localhost:8501..."
(cd frontend && npm run dev) &
FRONTEND_PID=$!

# Cleanup on exit (Ctrl+C)
cleanup() {
    echo ""
    echo "🛑 Shutting down all services..."
    if [ ! -z "$FRONTEND_PID" ]; then kill $FRONTEND_PID 2>/dev/null || true; fi
    if [ ! -z "$BACKEND_PID" ]; then kill $BACKEND_PID 2>/dev/null || true; fi
    if [ ! -z "$AUTH_PID" ]; then kill $AUTH_PID 2>/dev/null || true; fi
    echo "👋 All services stopped."
    exit 0
}

trap cleanup INT TERM

echo ""
echo "=========================================================="
echo "🌟 Application is ready!"
echo "   - Frontend (React + Vite): http://localhost:8501"
echo "   - Backend API (FastAPI):    http://localhost:8001"
echo "   - API Docs (Swagger):       http://localhost:8001/docs"
echo "   - Swiggy Auth Service:      http://localhost:3001"
echo "=========================================================="
echo "Press Ctrl+C to stop all services."
echo ""

# Keep script running
wait
