import {
  checkRateLimit,
  clearSessionCookie,
  createSessionCookie,
  isAdminAuthenticated,
  readJsonBody,
  sendJson,
  verifyAdminPassword,
} from "./_lib/security.mjs";

export default async function handler(req, res) {
  const method = req.method || "GET";

  if (method === "GET") {
    return sendJson(res, 200, {
      configured: Boolean(process.env.ADMIN_PASSWORD),
      authenticated: isAdminAuthenticated(req),
      envManaged: true,
    });
  }

  if (method === "DELETE") {
    return sendJson(res, 200, { authenticated: false }, { "Set-Cookie": clearSessionCookie() });
  }

  if (method === "POST") {
    const rl = checkRateLimit(req, "admin-auth", 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      return sendJson(
        res,
        429,
        { error: "Too many login attempts. Please try again later." },
        { "Retry-After": String(rl.retryAfter) }
      );
    }

    if (!process.env.ADMIN_PASSWORD) {
      return sendJson(res, 503, {
        error: "ADMIN_PASSWORD is not configured in Vercel Environment Variables.",
      });
    }

    const body = await readJsonBody(req);
    const password = typeof body.password === "string" ? body.password : "";
    if (!verifyAdminPassword(password)) {
      return sendJson(res, 401, { error: "Incorrect admin passphrase." });
    }

    return sendJson(
      res,
      200,
      { configured: true, authenticated: true },
      { "Set-Cookie": createSessionCookie() }
    );
  }

  return sendJson(res, 405, { error: "Method not allowed." });
}
