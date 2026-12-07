FROM python:3.13-slim

WORKDIR /app

# Install Node.js (for swiggy-auth) and curl (for healthchecks)
RUN apt-get update && apt-get install -y --no-install-recommends \
    nodejs \
    npm \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies from pyproject.toml
COPY pyproject.toml README.md ./
RUN pip install --no-cache-dir .

# Install swiggy-auth Node dependencies
COPY swiggy-auth/package*.json ./swiggy-auth/
RUN cd swiggy-auth && npm ci --omit=dev

# Copy application source
COPY backend/ ./backend/
COPY prompts/ ./prompts/
COPY swiggy-auth/ ./swiggy-auth/

# Persistent data directory (mount volume here in Railway/Render)
RUN mkdir -p /app/data

EXPOSE 8001

# Force swiggy-auth onto internal port 3001 so it doesn't collide with platform $PORT
CMD ["sh", "-c", "cd /app/swiggy-auth && PORT=3001 npm start & cd /app && exec uvicorn backend.app.main:app --host 0.0.0.0 --port ${PORT:-8001}"]
