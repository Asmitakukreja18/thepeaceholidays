import { getStore, saveStore } from "./_lib/db.mjs";
import { cleanStr, isAdminAuthenticated, parseEmbedUrl, readJsonBody, sendJson } from "./_lib/security.mjs";

const ALLOWED = new Set(["company", "destinations", "packages", "visas", "videos", "banners"]);

export default async function handler(req, res) {
  const method = req.method || "GET";
  const url = new URL(req.url, "http://localhost");
  const store = cleanStr(url.searchParams.get("store") || "", 30);

  if (!ALLOWED.has(store)) {
    return sendJson(res, 400, { error: "Invalid content store." });
  }

  try {
    if (method === "GET") {
      let data = await getStore(store);
      const includeAll = url.searchParams.get("scope") === "all" && isAdminAuthenticated(req);
      if (store === "videos" && !includeAll && Array.isArray(data)) {
        data = data.filter((v) => Boolean(v.published));
      }
      if (store === "banners" && !includeAll && Array.isArray(data)) {
        data = data.filter((b) => Boolean(b.active));
      }
      return sendJson(res, 200, { store, data });
    }

    if (!isAdminAuthenticated(req)) {
      return sendJson(res, 401, { error: "Admin authentication required." });
    }

    if (method === "PUT" || method === "POST") {
      const body = await readJsonBody(req);
      if (body.data === undefined) {
        return sendJson(res, 400, { error: "Missing data payload." });
      }
      const payload = body.data;
      if (store === "videos" && Array.isArray(payload)) {
        for (const v of payload) {
          if (v?.sourceType === "embed" && v?.embedInput) {
            const parsed = parseEmbedUrl(v.embedInput);
            if (parsed) {
              v.sourceType = parsed.sourceType;
              v.embedUrl = parsed.embedUrl;
            }
          }
        }
      }
      await saveStore(store, payload);
      return sendJson(res, 200, { store, data: payload, saved: true });
    }

    return sendJson(res, 405, { error: "Method not allowed." });
  } catch (err) {
    return sendJson(res, 500, { error: err?.message || "Server error." });
  }
}
