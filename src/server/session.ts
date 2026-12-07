// Stateless signed session cookie (HMAC-SHA256 via Web Crypto).
// Credentials come from env: AUTH_USERNAME, AUTH_PASSWORD, AUTH_SECRET.
// The signing key mixes in the username and password, so changing either one
// in the environment invalidates every existing session.

export const SESSION_COOKIE = "dl_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days, seconds

const enc = new TextEncoder();

export function authConfig() {
  const username = process.env.AUTH_USERNAME ?? "";
  const password = process.env.AUTH_PASSWORD ?? "";
  const secret = process.env.AUTH_SECRET ?? "";
  return { username, password, secret, configured: Boolean(username && password && secret.length >= 16) };
}

async function hmacKey(): Promise<CryptoKey | null> {
  const { username, password, secret, configured } = authConfig();
  if (!configured) return null;
  return crypto.subtle.importKey(
    "raw",
    enc.encode(`${secret}\u0000${username}\u0000${password}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function createSessionToken(): Promise<string> {
  const key = await hmacKey();
  if (!key) throw new Error("Authentication is not configured");
  const payload = b64url(enc.encode(JSON.stringify({ u: authConfig().username, exp: Date.now() + SESSION_MAX_AGE * 1000 })));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(payload)));
  return `${payload}.${b64url(sig)}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const key = await hmacKey();
  if (!key) return false;
  try {
    const valid = await crypto.subtle.verify("HMAC", key, fromB64url(sig), enc.encode(payload));
    if (!valid) return false;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(payload))) as { u?: string; exp?: number };
    return data.u === authConfig().username && typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

/** Constant-time string comparison (compares SHA-256 digests). */
export async function safeEqual(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const x = new Uint8Array(ha);
  const y = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
