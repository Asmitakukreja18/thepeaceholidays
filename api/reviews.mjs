import crypto from "node:crypto";
import { deleteReview, insertReview, isDatabaseConfigured, listReviews, updateReview } from "./_lib/db.mjs";
import { sendLeadNotification } from "./_lib/notify.mjs";
import {
  checkRateLimit,
  cleanInt,
  cleanStr,
  isAdminAuthenticated,
  parseEmbedUrl,
  readJsonBody,
  sendJson,
} from "./_lib/security.mjs";

export default async function handler(req, res) {
  const method = req.method || "GET";
  const url = new URL(req.url, "http://localhost");

  try {
    if (method === "GET") {
      const includeAll = url.searchParams.get("scope") === "all" && isAdminAuthenticated(req);
      const reviews = await listReviews(includeAll);
      return sendJson(res, 200, { reviews });
    }

    if (method === "POST") {
      const rl = checkRateLimit(req, "reviews-post", 6, 15 * 60 * 1000);
      if (!rl.allowed) {
        return sendJson(
          res,
          429,
          { error: "Too many review submissions. Please wait before posting again." },
          { "Retry-After": String(rl.retryAfter) }
        );
      }

      const body = await readJsonBody(req);
      const customerName = cleanStr(body.customerName, 100);
      const destination = cleanStr(body.destination, 120);
      const headline = cleanStr(body.headline, 160);
      const quote = cleanStr(body.quote, 1500);
      const rating = cleanInt(body.rating, 1, 5, 5);

      if (customerName.length < 2 || destination.length < 2 || quote.length < 10) {
        return sendJson(res, 400, { error: "Please enter your name, destination, and review." });
      }

      const isAdmin = isAdminAuthenticated(req);
      let sourceType = cleanStr(body.sourceType || "text", 20);
      let embedUrl = "";
      if (body.embedUrl) {
        const parsed = parseEmbedUrl(body.embedUrl);
        if (parsed) {
          sourceType = parsed.sourceType;
          embedUrl = parsed.embedUrl;
        }
      }

      const now = new Date().toISOString();
      const datePart = now.slice(2, 10).replace(/-/g, "");
      const rand = crypto.randomBytes(2).toString("hex").toUpperCase();

      const record = {
        id: `rev-${crypto.randomUUID().slice(0, 8)}`,
        referenceCode: `REV-${datePart}-${rand}`,
        customerName,
        destination,
        tripType: cleanStr(body.tripType || "Holiday Package", 80),
        rating,
        headline: headline || `${destination} Experience`,
        quote,
        sourceType,
        mp4Url: cleanStr(body.mp4Url, 400),
        webmUrl: cleanStr(body.webmUrl, 400),
        embedUrl,
        posterUrl: cleanStr(body.posterUrl || "assets/images/hero/hero-serenity.jpg", 400),
        verifiedSource: isAdmin ? "Published by The Peace Holidays Admin" : "Client Review Submission",
        status: isAdmin ? cleanStr(body.status || "published", 20) : "pending",
        featured: isAdmin ? Boolean(body.featured) : false,
        createdAt: now,
        updatedAt: now,
      };

      let savedToDb = false;
      if (isDatabaseConfigured() || process.env.VERCEL !== "1") {
        await insertReview(record);
        savedToDb = true;
      }
      const notifications = await sendLeadNotification({ kind: "review", record });
      return sendJson(res, 201, { review: record, savedToDb, notifications });
    }

    if (!isAdminAuthenticated(req)) {
      return sendJson(res, 401, { error: "Admin authentication required." });
    }

    if (method === "PATCH") {
      const body = await readJsonBody(req);
      const id = cleanStr(body.id, 64);
      if (!id) return sendJson(res, 400, { error: "Missing review id." });
      const patch = {};
      if (body.status !== undefined) patch.status = cleanStr(body.status, 20);
      if (body.featured !== undefined) patch.featured = Boolean(body.featured);
      if (body.customerName !== undefined) patch.customerName = cleanStr(body.customerName, 100);
      if (body.destination !== undefined) patch.destination = cleanStr(body.destination, 120);
      if (body.headline !== undefined) patch.headline = cleanStr(body.headline, 160);
      if (body.quote !== undefined) patch.quote = cleanStr(body.quote, 1500);
      if (body.rating !== undefined) patch.rating = cleanInt(body.rating, 1, 5, 5);

      const updated = await updateReview(id, patch);
      if (!updated) return sendJson(res, 404, { error: "Review not found." });
      return sendJson(res, 200, { review: updated });
    }

    if (method === "DELETE") {
      const id = cleanStr(url.searchParams.get("id") || "", 64);
      if (!id) return sendJson(res, 400, { error: "Missing review id." });
      await deleteReview(id);
      return sendJson(res, 200, { deleted: true });
    }

    return sendJson(res, 405, { error: "Method not allowed." });
  } catch (err) {
    return sendJson(res, 500, { error: err?.message || "Unable to process reviews." });
  }
}
