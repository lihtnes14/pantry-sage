import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOKENS_FILE = path.join(__dirname, "..", ".tokens.json");

let tokenData = null;

// Load persisted tokens on startup
try {
    if (fs.existsSync(TOKENS_FILE)) {
        const raw = fs.readFileSync(TOKENS_FILE, "utf-8");
        tokenData = JSON.parse(raw);
    }
} catch (e) {
    console.error("Failed to load saved tokens:", e.message);
}

export function saveTokens(data) {
    tokenData = {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresIn: data.expires_in,
        receivedAt: Date.now()
    };
    try {
        fs.writeFileSync(TOKENS_FILE, JSON.stringify(tokenData, null, 2), "utf-8");
    } catch (e) {
        console.error("Failed to persist tokens:", e.message);
    }
}

export function getTokens() {
    return tokenData;
}
