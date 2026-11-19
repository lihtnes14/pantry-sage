import { URLSearchParams } from "node:url";
import { config } from "./config.js";

export function createAuthorizationURL({
  codeChallenge,
  state
}) {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    state,
    scope: "mcp:tools"
  });

  return `${config.authorizeUrl}?${params.toString()}`;
}

export async function exchangeCode(code, codeVerifier) {
  const response = await fetch(config.tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      grant_type: "authorization_code",
      code,
      code_verifier: codeVerifier,
      redirect_uri: config.redirectUri
    })
  });

  if (!response.ok) {
    throw new Error(
      `Token exchange failed: ${await response.text()}`
    );
  }

  return response.json();
}

export async function refreshAccessToken(refreshToken) {
  const response = await fetch(config.tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      grant_type: "refresh_token",
      refresh_token: refreshToken
    })
  });

  if (!response.ok) {
    throw new Error(
      `Token refresh failed: ${await response.text()}`
    );
  }

  return response.json();
}