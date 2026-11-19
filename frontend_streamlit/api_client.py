import os
from typing import Dict, Any, List, Optional
import requests

API_BASE_URL = os.getenv("BACKEND_API_URL", "http://localhost:8001")

class APIClient:
    def __init__(self, base_url: str = API_BASE_URL):
        self.base_url = base_url.rstrip("/")

    def _headers(self, token: Optional[str] = None) -> Dict[str, str]:
        headers = {"Content-Type": "application/json"}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        return headers

    # ---------------- Auth ----------------
    def register(self, email: str, password: str, full_name: Optional[str] = None) -> Dict[str, Any]:
        resp = requests.post(
            f"{self.base_url}/auth/register",
            json={"email": email, "password": password, "full_name": full_name},
            headers=self._headers(),
            timeout=10
        )
        resp.raise_for_status()
        return resp.json()

    def login(self, email: str, password: str) -> Dict[str, Any]:
        resp = requests.post(
            f"{self.base_url}/auth/login",
            json={"email": email, "password": password},
            headers=self._headers(),
            timeout=10
        )
        resp.raise_for_status()
        return resp.json()

    def get_me(self, token: str) -> Dict[str, Any]:
        resp = requests.get(
            f"{self.base_url}/auth/me",
            headers=self._headers(token),
            timeout=10
        )
        resp.raise_for_status()
        return resp.json()

    # ---------------- Swiggy ----------------
    def get_swiggy_status(self, token: str) -> Dict[str, Any]:
        resp = requests.get(
            f"{self.base_url}/swiggy/status",
            headers=self._headers(token),
            timeout=10
        )
        resp.raise_for_status()
        return resp.json()

    def sync_swiggy_local(self, token: str) -> Dict[str, Any]:
        resp = requests.post(
            f"{self.base_url}/swiggy/sync-local",
            headers=self._headers(token),
            timeout=15
        )
        resp.raise_for_status()
        return resp.json()

    def save_swiggy_token(self, token: str, access_token: str) -> Dict[str, Any]:
        resp = requests.post(
            f"{self.base_url}/swiggy/tokens",
            json={"access_token": access_token},
            headers=self._headers(token),
            timeout=10
        )
        resp.raise_for_status()
        return resp.json()

    def disconnect_swiggy(self, token: str) -> Dict[str, Any]:
        resp = requests.delete(
            f"{self.base_url}/swiggy/disconnect",
            headers=self._headers(token),
            timeout=10
        )
        resp.raise_for_status()
        return resp.json()

    def get_addresses(self, token: str) -> List[Dict[str, Any]]:
        resp = requests.get(
            f"{self.base_url}/swiggy/addresses",
            headers=self._headers(token),
            timeout=15
        )
        resp.raise_for_status()
        return resp.json().get("addresses", [])

    # ---------------- Agent ----------------
    def start_session(self, token: str, query: str, address_id: Optional[str] = None) -> Dict[str, Any]:
        resp = requests.post(
            f"{self.base_url}/agent/start",
            json={"query": query, "address_id": address_id},
            headers=self._headers(token),
            timeout=120
        )
        resp.raise_for_status()
        return resp.json()

    def resume_ingredients(
        self,
        token: str,
        session_id: str,
        approved: bool,
        feedback: Optional[str] = ""
    ) -> Dict[str, Any]:
        resp = requests.post(
            f"{self.base_url}/agent/sessions/{session_id}/resume-ingredients",
            json={"approved": approved, "feedback": feedback},
            headers=self._headers(token),
            timeout=180
        )
        resp.raise_for_status()
        return resp.json()

    def resume_products(self, token: str, session_id: str, approved: bool) -> Dict[str, Any]:
        resp = requests.post(
            f"{self.base_url}/agent/sessions/{session_id}/resume-products",
            json={"products_approved": approved},
            headers=self._headers(token),
            timeout=120
        )
        resp.raise_for_status()
        return resp.json()

    def resume_order(
        self,
        token: str,
        session_id: str,
        approved: bool,
        payment_method: str = "UPI",
        generate_upi_qr: bool = True,
        intent_app: Optional[str] = None,
        address_id: Optional[str] = None
    ) -> Dict[str, Any]:
        resp = requests.post(
            f"{self.base_url}/agent/sessions/{session_id}/resume-order",
            json={
                "approved": approved,
                "payment_method": payment_method,
                "generate_upi_qr": generate_upi_qr,
                "intent_app": intent_app,
                "address_id": address_id
            },
            headers=self._headers(token),
            timeout=120
        )
        resp.raise_for_status()
        return resp.json()

    def list_sessions(self, token: str) -> List[Dict[str, Any]]:
        resp = requests.get(
            f"{self.base_url}/agent/sessions",
            headers=self._headers(token),
            timeout=10
        )
        resp.raise_for_status()
        return resp.json()

    def get_session_details(self, token: str, session_id: str) -> Dict[str, Any]:
        resp = requests.get(
            f"{self.base_url}/agent/sessions/{session_id}",
            headers=self._headers(token),
            timeout=10
        )
        resp.raise_for_status()
        return resp.json()

api = APIClient()
