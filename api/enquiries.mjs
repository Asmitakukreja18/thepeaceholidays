import crypto from "node:crypto";
import { deleteEnquiry, insertEnquiry, isDatabaseConfigured, listEnquiries, updateEnquiryStatus } from "./_lib/db.mjs";
import { sendEnquiryNotifications } from "./_lib/notify.mjs";
import {
  checkRateLimit,
  cleanInt,
  cleanStr,
  isAdminAuthenticated,
  isValidEmail,
  readJsonBody,
  sendJson,
} from "./_lib/security.mjs";

const VALID_STATUS = new Set(["new", "contacted", "quoted", "confirmed", "archived"]);

export default async function handler(req, res) {
  const method = req.method || "GET";
  const url = new URL(req.url, "http://localhost");

  try {
    if (method === "GET") {
      if (!isAdminAuthenticated(req)) {
        return sendJson(res, 401, { error: "Admin authentication required." });
      }
      const enquiries = await listEnquiries();
      return sendJson(res, 200, { enquiries });
    }

    if (method === "POST") {
      const rl = checkRateLimit(req, "enquiries-post", 10, 10 * 60 * 1000);
      if (!rl.allowed) {
        return sendJson(
          res,
          429,
          { error: "Too many enquiry requests. Please wait a moment and try again." },
          { "Retry-After": String(rl.retryAfter) }
        );
      }

      const body = await readJsonBody(req);
      const customerName = cleanStr(body.customerName, 120);
      const phone = cleanStr(body.phone, 40);
      const email = cleanStr(body.email, 160);

      if (customerName.length < 2) {
        return sendJson(res, 400, { error: "Please enter your full name." });
      }
      if (phone.replace(/[^0-9+]/g, "").length < 7) {
        return sendJson(res, 400, { error: "Please enter a valid contact phone or WhatsApp number." });
      }
      if (!isValidEmail(email)) {
        return sendJson(res, 400, { error: "Please enter a valid email address." });
      }

      const now = new Date().toISOString();
      const datePart = now.slice(2, 10).replace(/-/g, "");
      const rand = crypto.randomBytes(2).toString("hex").toUpperCase();

      const record = {
        id: crypto.randomUUID(),
        referenceCode: `TPH-${datePart}-${rand}`,
        createdAt: now,
        updatedAt: now,
        status: "new",
        source: cleanStr(body.source || "custom-trip-planner", 40),
        pageUrl: cleanStr(body.pageUrl, 240),
        customerName,
        phone,
        email,
        destination: cleanStr(body.destination, 160),
        travelDates: cleanStr(body.travelDates, 120),
        adults: cleanInt(body.adults, 1, 100, 2),
        children: cleanInt(body.children, 0, 50, 0),
        rooms: cleanInt(body.rooms, 1, 50, 1),
        budgetRange: cleanStr(body.budgetRange, 100),
        travelType: cleanStr(body.travelType, 80),
        serviceCategory: cleanStr(body.serviceCategory, 80),
        packageSlug: cleanStr(body.packageSlug, 100),
        visaCountry: cleanStr(body.visaCountry, 100),
        visaType: cleanStr(body.visaType, 80),
        notes: cleanStr(body.notes, 2000),
      };

      let savedToDb = false;
      if (isDatabaseConfigured() || process.env.VERCEL !== "1") {
        await insertEnquiry(record);
        savedToDb = true;
      }

      const notifications = await sendEnquiryNotifications(record);
      return sendJson(res, 201, { enquiry: record, savedToDb, notifications });
    }

    if (!isAdminAuthenticated(req)) {
      return sendJson(res, 401, { error: "Admin authentication required." });
    }

    if (method === "PATCH") {
      const body = await readJsonBody(req);
      const id = cleanStr(body.id, 64);
      const status = cleanStr(body.status, 30);
      if (!id || !VALID_STATUS.has(status)) {
        return sendJson(res, 400, { error: "Invalid enquiry update." });
      }
      const updated = await updateEnquiryStatus(id, status);
      if (!updated) return sendJson(res, 404, { error: "Enquiry not found." });
      return sendJson(res, 200, { enquiry: updated });
    }

    if (method === "DELETE") {
      const id = cleanStr(url.searchParams.get("id") || "", 64);
      if (!id) return sendJson(res, 400, { error: "Missing enquiry id." });
      await deleteEnquiry(id);
      return sendJson(res, 200, { deleted: true });
    }

    return sendJson(res, 405, { error: "Method not allowed." });
  } catch (err) {
    return sendJson(res, 500, { error: err?.message || "Unable to process enquiry." });
  }
}
