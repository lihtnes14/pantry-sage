
import express from "express";
import "dotenv/config";

import { config } from "./config.js";
import { generatePKCE } from "./pkce.js";

import {
    createAuthorizationURL,
    exchangeCode
} from "./oauth.js";

import {
    saveTokens,
    getTokens
} from "./token-manager.js";

const app = express();

// Health check for Render
app.get("/health", (req, res) => {
    res.json({ status: "healthy", service: "swiggy-auth" });
});

// Temporary OAuth session storage
const pendingAuth = new Map();

// 1. Start OAuth login
app.get("/login", (req, res) => {
    const {
        codeVerifier,
        codeChallenge,
        state
    } = generatePKCE();

    pendingAuth.set(state, {
        codeVerifier,
        createdAt: Date.now()
    });

    const authUrl = createAuthorizationURL({
        codeChallenge,
        state
    });

    res.redirect(authUrl);
});

// 2. Handle Swiggy callback
app.get("/callback", async (req, res) => {
    try {
        const { code, state, error } = req.query;

        if (error) {
            return res.status(400).send("Authorization denied");
        }

        if (!code || !state) {
            return res.status(400).send("Missing OAuth parameters");
        }

        const session = pendingAuth.get(state);

        if (!session) {
            return res.status(400).send("Invalid OAuth state");
        }

        pendingAuth.delete(state);

        if (Date.now() - session.createdAt > 600000) {
            return res.status(400).send("OAuth session expired");
        }

        const tokenData = await exchangeCode(
            code,
            session.codeVerifier
        );

        saveTokens(tokenData);

        res.send("Swiggy authentication successful!");

    } catch (err) {
        console.error("OAuth error:", err.message);
        res.status(500).send("Authentication failed");
    }
});

// 3. Internal endpoint for Python
app.get("/internal/access-token", (req, res) => {

    const apiKey = req.headers["x-api-key"];

    if (!process.env.INTERNAL_API_KEY ||
        apiKey !== process.env.INTERNAL_API_KEY) {
        return res.status(401).json({
            error: "Unauthorized"
        });
    }

    const tokens = getTokens();

    if (!tokens?.accessToken) {
        return res.status(401).json({
            error: "Please authenticate with Swiggy first"
        });
    }

    res.json({
        access_token: tokens.accessToken
    });
});

// 4. Start server AFTER registering routes
app.listen(config.port, () => {
    console.log(
        `Authentication service running on http://localhost:${config.port}`
    );
});
