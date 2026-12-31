import crypto from "node:crypto";

const SESSION_COOKIE = "tph_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

// Warm-instance sliding-window rate limiter
const rateBuckets = new Map();

export function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

export function checkRateLimit(req, bucketName, maxHits, windowMs) {
  const ip = getClientIp(req);
  const key = `${bucketName}:${ip}`;
  const now = Date.now();
  const list = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (list.length >= maxHits) {
    const oldest = list[0];
    const retrySec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    return { allowed: false, retryAfter: retrySec };
  }
  list.push(now);
  rateBuckets.set(key, list);
  return { allowed: true, retryAfter: 0 };
}

export function sendJson(res, status, payload, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(payload, null, 2));
}

export async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function cleanStr(val, maxLen = 500) {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

export function cleanInt(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function parseEmbedUrl(rawUrl) {
  const trimmed = cleanStr(rawUrl, 500);
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)) {
      let id = url.searchParams.get("v") || "";
      if (!id && url.pathname.startsWith("/shorts/")) id = url.pathname.split("/shorts/")[1]?.split("/")[0] || "";
      if (!id && url.pathname.startsWith("/embed/")) id = url.pathname.split("/embed/")[1]?.split("/")[0] || "";
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { sourceType: "youtube", embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0` };
      }
    }
    if (host === "youtu.be") {
      const id = url.pathname.replace(/^\//, "").split("/")[0] || "";
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { sourceType: "youtube", embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0` };
      }
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const segs = url.pathname.split("/").filter(Boolean);
      const id = segs[segs.length - 1] || "";
      if (/^\d{5,15}$/.test(id)) {
        return { sourceType: "vimeo", embedUrl: `https://player.vimeo.com/video/${id}` };
      }
    }
  } catch {
    return null;
  }
  return null;
}

function getSigningSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (process.env.ADMIN_PASSWORD) {
    return crypto.createHash("sha256").update(`tph-session:${process.env.ADMIN_PASSWORD}`).digest("hex");
  }
  return crypto.createHash("sha256").update(`tph-dev-fallback:${process.cwd()}`).digest("hex");
}

export function verifyAdminPassword(attempt) {
  const configured = process.env.ADMIN_PASSWORD;
  if (!configured || typeof attempt !== "string") return false;
  const a = Buffer.from(attempt, "utf8");
  const b = Buffer.from(configured, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function createSessionCookie() {
  const payload = Buffer.from(
    JSON.stringify({ exp: Date.now() + SESSION_TTL_MS, nonce: crypto.randomBytes(8).toString("hex") })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", getSigningSecret()).update(payload).digest("base64url");
  const secure = process.env.VERCEL === "1" || process.env.NODE_ENV === "production" ? "; Secure" : "";
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  return `${SESSION_COOKIE}=${payload}.${sig}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function isAdminAuthenticated(req) {
  const cookieHeader = req.headers.cookie || "";
  const match = cookieHeader.split(";").map((c) => c.trim()).find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  if (!match) return false;
  const token = match.slice(SESSION_COOKIE.length + 1);
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = crypto.createHmac("sha256", getSigningSecret()).update(payload).digest("base64url");
  const bufA = Buffer.from(sig, "utf8");
  const bufB = Buffer.from(expected, "utf8");
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}
