/* ==========================================================================
   THE PEACE HOLIDAYS — DATA STORE CLIENT & HELPERS
   Reads live PHP endpoints (Hostinger / server.py) with static JSON fallback.
   ========================================================================== */

(function () {
  "use strict";

  const cache = new Map();

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatInr(num) {
    const n = Number(num);
    if (!Number.isFinite(n)) return "";
    return "₹" + n.toLocaleString("en-IN");
  }

  function buildWhatsAppUrl(message, number) {
    const phone = String(number || "918169473039").replace(/[^0-9]/g, "");
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  }

  async function fetchStore(name, scope) {
    const key = `${name}:${scope || "pub"}`;
    if (cache.has(key)) return cache.get(key);

    if (window.location.protocol !== "file:") {
      const apiUrl = `/api/content?store=${encodeURIComponent(name)}${scope === "all" ? "&scope=all" : ""}`;
      try {
        const res = await fetch(apiUrl, { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (json && json.data !== undefined) {
            cache.set(key, json.data);
            return json.data;
          }
        }
      } catch {
        // Fallback to static JSON
      }

      try {
        const staticRes = await fetch(`data/${name}.json`, { cache: "no-store" });
        if (staticRes.ok) {
          const staticData = await staticRes.json();
          cache.set(key, staticData);
          return staticData;
        }
      } catch {
        // Fallback to embedded TPH_FALLBACK
      }
    }

    if (window.TPH_FALLBACK && window.TPH_FALLBACK[name] !== undefined) {
      return window.TPH_FALLBACK[name];
    }
    throw new Error(`Could not load ${name} data.`);
  }

  async function fetchReviews(scope) {
    if (window.location.protocol !== "file:") {
      const apiUrl = `/api/reviews${scope === "all" ? "?scope=all" : ""}`;
      try {
        const res = await fetch(apiUrl, { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.reviews)) return json.reviews;
        }
      } catch {
        // Fallback to static JSON
      }
      try {
        const staticRes = await fetch("data/reviews.json", { cache: "no-store" });
        if (staticRes.ok) {
          const items = await staticRes.json();
          return Array.isArray(items) ? items.filter((r) => scope === "all" || r.status === "published") : [];
        }
      } catch {
        // Fallback below
      }
    }

    const fb = (window.TPH_FALLBACK && window.TPH_FALLBACK.reviews) || [];
    return fb.filter((r) => scope === "all" || r.status === "published");
  }

  async function submitEnquiry(payload) {
    const res = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Unable to submit enquiry. Please verify your details.");
    }
    const enquiry = Object.assign({}, data.enquiry || {}, {
      _meta: {
        savedToDb: Boolean(data.savedToDb),
        notifications: data.notifications || { emailSent: false, webhookSent: false, configured: false },
      },
    });
    return enquiry;
  }

  async function uploadMediaFile(file, opts) {
    if (!file) return null;
    const purpose = opts?.purpose || "admin";
    const resourceType = opts?.resourceType || (file.type.startsWith("image/") ? "image" : "video");

    // 1. Request signed upload config (Cloudinary on Vercel) or local mode indicator
    const signRes = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purpose, resourceType }),
    });
    const signData = await signRes.json().catch(() => ({}));

    if (signRes.ok && signData.mode === "cloudinary") {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("api_key", signData.apiKey);
      fd.append("timestamp", String(signData.timestamp));
      fd.append("signature", signData.signature);
      fd.append("folder", signData.folder);

      const cldRes = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(signData.cloudName)}/${encodeURIComponent(signData.resourceType)}/upload`,
        { method: "POST", body: fd }
      );
      const cldData = await cldRes.json().catch(() => ({}));
      if (!cldRes.ok || !cldData.secure_url) {
        throw new Error(cldData.error?.message || "Cloudinary upload failed.");
      }
      return cldData.secure_url;
    }

    if (signRes.ok && signData.mode === "local") {
      const fd = new FormData();
      fd.append("purpose", purpose);
      fd.append(resourceType === "image" ? "poster" : "video", file);
      const localRes = await fetch("/api/upload", { method: "POST", body: fd });
      const localData = await localRes.json().catch(() => ({}));
      if (!localRes.ok) throw new Error(localData.error || "Local upload failed.");
      return localData.posterUrl || localData.mp4Url || localData.webmUrl || null;
    }

    throw new Error(signData.error || "Upload service is not configured.");
  }

  function getParam(key) {
    return new URLSearchParams(window.location.search).get(key) || "";
  }

  window.TPHStore = {
    escapeHtml,
    formatInr,
    buildWhatsAppUrl,
    fetchStore,
    fetchReviews,
    submitEnquiry,
    uploadMediaFile,
    getParam,
    clearCache: () => cache.clear(),
  };
})();
