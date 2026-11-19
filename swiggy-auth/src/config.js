import "dotenv/config";

export const config = {
  port: process.env.PORT || 3001,
  clientId: process.env.SWIGGY_CLIENT_ID,
  redirectUri: process.env.REDIRECT_URI,

  authorizeUrl: "https://mcp.swiggy.com/auth/authorize",
  tokenUrl: "https://mcp.swiggy.com/auth/token"
};