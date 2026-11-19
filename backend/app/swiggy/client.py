import json
import httpx
from typing import Dict, Any, List, Optional
from langchain_mcp_adapters.client import MultiServerMCPClient
from backend.app.config import settings, BASE_DIR

async def fetch_token_from_local_auth_service() -> str:
    """Fetch access token from the local node auth service (localhost:3001) with fallback to saved tokens file."""
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{settings.SWIGGY_AUTH_SERVICE_URL}/internal/access-token",
                headers={"x-api-key": settings.SWIGGY_INTERNAL_API_KEY},
                timeout=5.0
            )
            response.raise_for_status()
            return response.json()["access_token"]
    except Exception as http_err:
        # Fallback: if auth service is not currently running, check persisted .tokens.json
        tokens_file = BASE_DIR / "swiggy-auth" / ".tokens.json"
        if tokens_file.exists():
            try:
                with open(tokens_file, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    if data.get("accessToken"):
                        return data["accessToken"]
            except Exception:
                pass
        raise http_err

def get_mcp_client_for_token(access_token: str) -> MultiServerMCPClient:
    """Create a MultiServerMCPClient scoped to a specific user's Swiggy access token."""
    return MultiServerMCPClient({
        "swiggy-instamart": {
            "transport": "streamable_http",
            "url": settings.SWIGGY_MCP_URL,
            "headers": {
                "Authorization": f"Bearer {access_token}"
            }
        }
    })

async def get_user_addresses(access_token: str) -> List[Dict[str, Any]]:
    """Fetch saved delivery addresses for the user from Swiggy Instamart."""
    client = get_mcp_client_for_token(access_token)
    tools = await client.get_tools()
    tools_by_name = {t.name: t for t in tools}
    
    if "get_addresses" not in tools_by_name:
        raise ValueError("get_addresses tool not found in Swiggy MCP client")
        
    result = await tools_by_name["get_addresses"].ainvoke({})
    return result
