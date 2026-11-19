const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8001';

const headers = (token) => {
  const h = { 'Content-Type': 'application/json' };
  if (token) {
    h['Authorization'] = `Bearer ${token}`;
  }
  return h;
};

export const api = {
  // Auth
  async register(email, password, fullName) {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ email, password, full_name: fullName }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Registration failed' }));
      throw new Error(err.detail || 'Registration failed');
    }
    return res.json();
  },

  async login(email, password) {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Login failed' }));
      throw new Error(err.detail || 'Login failed');
    }
    return res.json();
  },

  async getMe(token) {
    const res = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: headers(token),
    });
    if (!res.ok) throw new Error('Failed to fetch user profile');
    return res.json();
  },

  // Swiggy
  async getSwiggyStatus(token) {
    const res = await fetch(`${API_BASE_URL}/swiggy/status`, {
      headers: headers(token),
    });
    if (!res.ok) throw new Error('Failed to fetch Swiggy status');
    return res.json();
  },

  async syncSwiggyLocal(token) {
    const res = await fetch(`${API_BASE_URL}/swiggy/sync-local`, {
      method: 'POST',
      headers: headers(token),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to sync with local Swiggy auth' }));
      throw new Error(err.detail || 'Failed to sync with local Swiggy auth');
    }
    return res.json();
  },

  async saveSwiggyToken(token, accessToken) {
    const res = await fetch(`${API_BASE_URL}/swiggy/tokens`, {
      method: 'POST',
      headers: headers(token),
      body: JSON.stringify({ access_token: accessToken }),
    });
    if (!res.ok) throw new Error('Failed to save manual token');
    return res.json();
  },

  async disconnectSwiggy(token) {
    const res = await fetch(`${API_BASE_URL}/swiggy/disconnect`, {
      method: 'DELETE',
      headers: headers(token),
    });
    if (!res.ok) throw new Error('Failed to disconnect Swiggy');
    return res.json();
  },

  async getAddresses(token) {
    const res = await fetch(`${API_BASE_URL}/swiggy/addresses`, {
      headers: headers(token),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to fetch addresses' }));
      throw new Error(err.detail || 'Failed to fetch addresses');
    }
    const data = await res.json();
    return data.addresses || [];
  },

  // Agent Sessions
  async startSession(token, query, addressId) {
    const res = await fetch(`${API_BASE_URL}/agent/start`, {
      method: 'POST',
      headers: headers(token),
      body: JSON.stringify({ query, address_id: addressId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Agent failed to start' }));
      throw new Error(err.detail || 'Agent failed to start');
    }
    return res.json();
  },

  async resumeIngredients(token, sessionId, approved, feedback = '') {
    const res = await fetch(`${API_BASE_URL}/agent/sessions/${sessionId}/resume-ingredients`, {
      method: 'POST',
      headers: headers(token),
      body: JSON.stringify({ approved, feedback }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to process ingredient approval' }));
      throw new Error(err.detail || 'Failed to process ingredient approval');
    }
    return res.json();
  },

  async resumeProducts(token, sessionId, approved) {
    const res = await fetch(`${API_BASE_URL}/agent/sessions/${sessionId}/resume-products`, {
      method: 'POST',
      headers: headers(token),
      body: JSON.stringify({ products_approved: approved }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to process product approval' }));
      throw new Error(err.detail || 'Failed to process product approval');
    }
    return res.json();
  },

  async resumeOrder(token, sessionId, approved, paymentMethod = 'UPI', generateUpiQr = true, intentApp = null, addressId = null) {
    const res = await fetch(`${API_BASE_URL}/agent/sessions/${sessionId}/resume-order`, {
      method: 'POST',
      headers: headers(token),
      body: JSON.stringify({
        approved,
        payment_method: paymentMethod,
        generate_upi_qr: generateUpiQr,
        intent_app: intentApp,
        address_id: addressId,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Order confirmation failed' }));
      throw new Error(err.detail || 'Order confirmation failed');
    }
    return res.json();
  },

  async listSessions(token) {
    const res = await fetch(`${API_BASE_URL}/agent/sessions`, {
      headers: headers(token),
    });
    if (!res.ok) throw new Error('Failed to list sessions');
    return res.json();
  },

  async getSessionDetails(token, sessionId) {
    const res = await fetch(`${API_BASE_URL}/agent/sessions/${sessionId}`, {
      headers: headers(token),
    });
    if (!res.ok) throw new Error('Failed to fetch session details');
    return res.json();
  },
};

// Helpers
export function parseMcpAddresses(rawAddresses) {
  const results = [];
  if (!rawAddresses) return results;

  let rawText = '';
  if (Array.isArray(rawAddresses)) {
    for (const item of rawAddresses) {
      if (item && typeof item === 'object' && item.text) {
        rawText += item.text + '\n';
      } else if (typeof item === 'string') {
        rawText += item + '\n';
      }
    }
  } else if (typeof rawAddresses === 'string') {
    rawText = rawAddresses;
  }

  // Regex to extract: 1. [Tag] Name: Address (ID: <id>)
  const regex = /(\d+\.\s*\[[^\]]+\][^:]+:[^()]+)\(ID:\s*([^)]+)\)/g;
  let match;
  while ((match = regex.exec(rawText)) !== null) {
    const label = match[1].trim().replace(/\n/g, ' ');
    const id = match[2].trim();
    results.push({ label, id });
  }

  // Fallback: any ID: <id>
  if (results.length === 0 && rawText) {
    const idRegex = /ID:\s*([A-Za-z0-9_-]+)/g;
    let idx = 1;
    while ((match = idRegex.exec(rawText)) !== null) {
      results.push({ label: `Address ${idx} (${match[1]})`, id: match[1] });
      idx++;
    }
  }

  return results;
}

export function extractBridgeUrl(obj) {
  if (!obj) return null;
  if (typeof obj === 'string') {
    if (obj.includes('bridgeUrl') || obj.includes('bridge_url') || obj.includes('deeplink-redirect')) {
      const match = obj.match(/["']?(?:bridgeUrl|bridge_url|paymentUrl|redirectUrl)["']?\s*[:=]\s*["'](https?:\/\/[^"'\s]+)["']/i);
      if (match) return match[1];
      const directMatch = obj.match(/(https:\/\/mcp\.swiggy\.com\/deeplink-redirect\?[^\s"']+)/);
      if (directMatch) return directMatch[1];
    }
    if (obj.includes('{') && obj.includes('}')) {
      try {
        const parsed = JSON.parse(obj);
        return extractBridgeUrl(parsed);
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  if (Array.isArray(obj)) {
    for (const item of obj) {
      const res = extractBridgeUrl(item);
      if (res) return res;
    }
  } else if (typeof obj === 'object') {
    for (const [key, value] of Object.entries(obj)) {
      if (['bridgeurl', 'bridge_url', 'paymenturl', 'payment_url', 'redirecturl'].includes(key.toLowerCase()) && typeof value === 'string') {
        return value;
      }
      const res = extractBridgeUrl(value);
      if (res) return res;
    }
  }

  return null;
}
