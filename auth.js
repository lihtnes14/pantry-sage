
import crypto from "node:crypto";

const codeVerifier = crypto.randomBytes(32).toString("base64url");

const codeChallenge = crypto
  .createHash("sha256")
  .update(codeVerifier)
  .digest("base64url");

const state = crypto.randomBytes(32).toString("hex");

console.log("Verifier:", codeVerifier);
console.log("Challenge:", codeChallenge);
console.log("State:", state);
