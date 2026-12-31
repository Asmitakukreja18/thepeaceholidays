import crypto from "node:crypto";
import { checkRateLimit, cleanStr, isAdminAuthenticated, readJsonBody, sendJson } from "./_lib/security.mjs";

export default async function handler(req, res) {
  const method = req.method || "GET";
  if (method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  const rl = checkRateLimit(req, "upload-sign", 20, 10 * 60 * 1000);
  if (!rl.allowed) {
    return sendJson(
      res,
      429,
      { error: "Too many upload requests. Please try again shortly." },
      { "Retry-After": String(rl.retryAfter) }
    );
  }

  const body = await readJsonBody(req);
  const purpose = cleanStr(body.purpose || "admin", 20);
  const resourceType = body.resourceType === "image" ? "image" : "video";

  if (purpose !== "review" && !isAdminAuthenticated(req)) {
    return sendJson(res, 401, { error: "Admin authentication required." });
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return sendJson(res, 503, {
      error: "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Vercel Environment Variables, or paste a direct video CDN URL.",
    });
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = purpose === "review" ? "thepeaceholidays/reviews" : "thepeaceholidays/media";
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

  return sendJson(res, 200, {
    mode: "cloudinary",
    cloudName,
    apiKey,
    timestamp,
    folder,
    resourceType,
    signature,
  });
}
