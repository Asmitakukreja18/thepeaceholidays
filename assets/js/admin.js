/* ==========================================================================
   THE PEACE HOLIDAYS — FULL ADMIN OPERATIONS CONSOLE
   Manages:
   1. Visa Countries, Categories, Fees & Disclaimers
   2. Destinations (with video/poster gallery)
   3. Holiday Packages (pricing, duration, itinerary)
   4. Video Gallery (hero, destination cards, vertical reels)
   5. Homepage Promotional Video Banners
   6. Customer Testimonials & Reviews (moderation + video uploads)
   7. Customer Enquiries (status workflow + WhatsApp quick reply)
   8. Security / Passphrase
   ========================================================================== */

(function () {
  "use strict";

  const state = {
    configured: true,
    authenticated: false,
    envManaged: false,
    activeTab: "visas",
    toast: null,
    visas: { categories: [], authorityDisclaimer: "", countries: [] },
    destinations: [],
    packages: [],
    videos: [],
    banners: [],
    reviews: [],
    enquiries: [],
    editingIndex: null,
  };

  function showToast(type, text) {
    state.toast = { type, text };
    render();
  }

  async function apiJson(url, opts) {
    const res = await fetch(url, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Operation failed.");
    return data;
  }

  async function uploadMedia({ videoFile, posterFile }) {
    const out = {};
    if (videoFile) {
      const url = await TPHStore.uploadMediaFile(videoFile, { purpose: "admin", resourceType: "video" });
      if (url) {
        if (url.toLowerCase().includes(".webm")) out.webmUrl = url;
        else out.mp4Url = url;
      }
    }
    if (posterFile) {
      const pUrl = await TPHStore.uploadMediaFile(posterFile, { purpose: "admin", resourceType: "image" });
      if (pUrl) out.posterUrl = pUrl;
    }
    return out;
  }

  async function saveStore(name, data) {
    await apiJson(`/api/content?store=${encodeURIComponent(name)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
    });
    TPHStore.clearCache();
  }

  async function loadAllData() {
    const [visas, destinations, packages, videos, banners, revRes, enqRes] = await Promise.all([
      TPHStore.fetchStore("visas", "all"),
      TPHStore.fetchStore("destinations", "all"),
      TPHStore.fetchStore("packages", "all"),
      TPHStore.fetchStore("videos", "all"),
      TPHStore.fetchStore("banners", "all"),
      apiJson("/api/reviews?scope=all"),
      apiJson("/api/enquiries"),
    ]);
    state.visas = visas;
    state.destinations = destinations;
    state.packages = packages;
    state.videos = videos;
    state.banners = banners;
    state.reviews = revRes.reviews || [];
    state.enquiries = enqRes.enquiries || [];
  }

  async function checkAuth() {
    try {
      const auth = await apiJson("/api/auth");
      state.configured = Boolean(auth.configured);
      state.authenticated = Boolean(auth.authenticated);
      state.envManaged = Boolean(auth.envManaged);
      if (state.authenticated) await loadAllData();
    } catch {
      state.configured = false;
      state.authenticated = false;
    }
    render();
  }

  function renderAuthGate() {
    return `
      <div class="admin-login-box">
        <p class="eyebrow">Operations Access</p>
        <h1 class="font-display" style="margin:0.3rem 0 0.5rem; color:var(--tph-teal);">
          ${state.configured ? "Admin Console Sign In" : "Initialize Admin Passphrase"}
        </h1>
        <p style="font-size:0.86rem; color:var(--tph-ink-muted); margin-bottom:1.25rem;">
          ${
            state.configured
              ? "Sign in to manage visas, destinations, packages, promotional banners, videos, reviews, and customer enquiries."
              : "First-time setup: create an admin passphrase (minimum 8 characters) to lock this operations console."
          }
        </p>
        ${state.toast ? `<div class="admin-toast ${state.toast.type === "ok" ? "is-ok" : "is-err"}">${TPHStore.escapeHtml(state.toast.text)}</div>` : ""}
        <form id="admin-auth-form" class="form-grid">
          <div>
            <label class="field-label" for="admin-pass-input">Admin Passphrase</label>
            <input class="field-control" id="admin-pass-input" type="password" required minlength="8" placeholder="Enter at least 8 characters" />
          </div>
          <button type="submit" class="btn btn-primary">${state.configured ? "Sign In" : "Set Passphrase & Open Console"}</button>
        </form>
      </div>
    `;
  }

  function renderVisasTab() {
    const categories = state.visas.categories || [];
    const countries = state.visas.countries || [];
    const editItem = state.editingIndex !== null ? countries[state.editingIndex] : null;

    return `
      <div class="admin-panel" style="display:grid; gap:1.5rem;">
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:1rem;">
          <div>
            <h2 class="font-display" style="margin:0; color:var(--tph-teal);">Visa Countries, Categories &amp; Pricing (${countries.length})</h2>
            <p style="margin:0.25rem 0 0; font-size:0.84rem; color:var(--tph-ink-muted);">All Embassy fees, VFS fees, service charges, selling prices, processing times, and required documents update the live Visa Portal.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-visa">+ Add Visa Country</button>
        </div>

        <form id="visa-disclaimer-form" class="form-grid" style="padding:1rem; border-radius:10px; background:var(--tph-ivory); border:1px solid var(--tph-border);">
          <label class="field-label" for="visa-disc-text">Global Authority &amp; Non-Guarantee Disclaimer</label>
          <textarea class="field-control" id="visa-disc-text" rows="2">${TPHStore.escapeHtml(state.visas.authorityDisclaimer || "")}</textarea>
          <button type="submit" class="btn btn-teal btn-sm" style="justify-self:start;">Save Disclaimer</button>
        </form>

        ${
          state.editingIndex !== null
            ? `
          <form id="visa-edit-form" class="form-grid" style="padding:1.25rem; border:2px solid var(--tph-gold); border-radius:12px; background:var(--tph-white);">
            <h3 class="font-display" style="margin:0; color:var(--tph-teal);">${editItem ? `Edit ${TPHStore.escapeHtml(editItem.country)}` : "Add New Visa Country"}</h3>
            <div class="form-grid form-grid-3">
              <div><label class="field-label">Country Name *</label><input class="field-control" name="country" required value="${TPHStore.escapeHtml(editItem?.country || "")}" /></div>
              <div><label class="field-label">Slug *</label><input class="field-control" name="slug" required value="${TPHStore.escapeHtml(editItem?.slug || "")}" placeholder="e.g., japan" /></div>
              <div><label class="field-label">Flag Emoji &amp; ISO</label><div style="display:flex; gap:0.5rem;"><input class="field-control" name="flag" value="${TPHStore.escapeHtml(editItem?.flag || "🏳️")}" style="width:70px;" /><input class="field-control" name="isoCode" value="${TPHStore.escapeHtml(editItem?.isoCode || "")}" placeholder="JP" /></div></div>
            </div>
            <div class="form-grid form-grid-3">
              <div>
                <label class="field-label">Category</label>
                <select class="field-control" name="category">
                  ${categories.map((c) => `<option value="${c.id}" ${editItem?.category === c.id ? "selected" : ""}>${TPHStore.escapeHtml(c.label)}</option>`).join("")}
                </select>
              </div>
              <div><label class="field-label">Region</label><input class="field-control" name="region" value="${TPHStore.escapeHtml(editItem?.region || "Asia")}" /></div>
              <div><label class="field-label">Visa Types (comma-sep)</label><input class="field-control" name="visaTypes" value="${TPHStore.escapeHtml((editItem?.visaTypes || ["Tourist"]).join(", "))}" /></div>
            </div>
            <div class="form-grid form-grid-2">
              <div><label class="field-label">Embassy Fee</label><input class="field-control" name="embassyFee" value="${TPHStore.escapeHtml(editItem?.embassyFee || "")}" /></div>
              <div><label class="field-label">VFS Fee</label><input class="field-control" name="vfsFee" value="${TPHStore.escapeHtml(editItem?.vfsFee || "N/A")}" /></div>
              <div><label class="field-label">Service Charges</label><input class="field-control" name="serviceCharge" value="${TPHStore.escapeHtml(editItem?.serviceCharge || "")}" /></div>
              <div><label class="field-label">Selling Price</label><input class="field-control" name="sellingPrice" value="${TPHStore.escapeHtml(editItem?.sellingPrice || "")}" /></div>
            </div>
            <div class="form-grid form-grid-3">
              <div><label class="field-label">Processing Time</label><input class="field-control" name="processingTime" value="${TPHStore.escapeHtml(editItem?.processingTime || "")}" /></div>
              <div><label class="field-label">Stay &amp; Validity</label><input class="field-control" name="stayAndValidity" value="${TPHStore.escapeHtml(editItem?.stayAndValidity || "")}" /></div>
              <div><label class="field-label">Verification Note</label><input class="field-control" name="lastVerified" value="${TPHStore.escapeHtml(editItem?.lastVerified || "Verified by Visa Desk")}" /></div>
            </div>
            <div><label class="field-label">Summary</label><textarea class="field-control" name="summary" rows="2">${TPHStore.escapeHtml(editItem?.summary || "")}</textarea></div>
            <div><label class="field-label">Required Documents (one per line)</label><textarea class="field-control" name="documents" rows="4">${TPHStore.escapeHtml((editItem?.documents || []).join("\n"))}</textarea></div>
            <div><label class="field-label">Workflow / Authority Notes (one per line)</label><textarea class="field-control" name="workflowNotes" rows="2">${TPHStore.escapeHtml((editItem?.workflowNotes || []).join("\n"))}</textarea></div>
            <div style="display:flex; gap:0.65rem;">
              <button type="submit" class="btn btn-primary btn-sm">Save Visa Country</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-cancel-edit">Cancel</button>
            </div>
          </form>
        `
            : ""
        }

        <div class="admin-list">
          ${countries
            .map(
              (c, idx) => `
            <div class="admin-row">
              <div>
                <strong>${c.flag} ${TPHStore.escapeHtml(c.country)}</strong>
                <span class="badge badge-gold" style="margin-left:0.5rem;">${TPHStore.escapeHtml(c.category)}</span>
                <div style="font-size:0.78rem; color:var(--tph-ink-muted); margin-top:0.25rem;">
                  Embassy: ${TPHStore.escapeHtml(c.embassyFee)} | VFS: ${TPHStore.escapeHtml(c.vfsFee)} | Service: ${TPHStore.escapeHtml(c.serviceCharge)} | Selling: <strong>${TPHStore.escapeHtml(c.sellingPrice)}</strong>
                </div>
              </div>
              <div class="admin-row-actions">
                <button type="button" class="btn btn-outline btn-sm" data-edit-visa="${idx}">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-del-visa="${idx}">Delete</button>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function renderDestinationsTab() {
    const items = state.destinations || [];
    const editItem = state.editingIndex !== null ? items[state.editingIndex] : null;
    return `
      <div class="admin-panel" style="display:grid; gap:1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
          <h2 class="font-display" style="margin:0; color:var(--tph-teal);">Destinations (${items.length})</h2>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-dest">+ Add Destination</button>
        </div>

        ${
          state.editingIndex !== null
            ? `
          <form id="dest-edit-form" class="form-grid" style="padding:1.25rem; border:2px solid var(--tph-gold); border-radius:12px;">
            <h3 class="font-display" style="margin:0;">${editItem ? `Edit ${TPHStore.escapeHtml(editItem.name)}` : "Add Destination"}</h3>
            <div class="form-grid form-grid-3">
              <div><label class="field-label">Name *</label><input class="field-control" name="name" required value="${TPHStore.escapeHtml(editItem?.name || "")}" /></div>
              <div><label class="field-label">Slug *</label><input class="field-control" name="slug" required value="${TPHStore.escapeHtml(editItem?.slug || "")}" /></div>
              <div><label class="field-label">Country *</label><input class="field-control" name="country" required value="${TPHStore.escapeHtml(editItem?.country || "")}" /></div>
            </div>
            <div class="form-grid form-grid-3">
              <div>
                <label class="field-label">Scope</label>
                <select class="field-control" name="scope">
                  <option value="international" ${editItem?.scope === "international" ? "selected" : ""}>International</option>
                  <option value="domestic" ${editItem?.scope === "domestic" ? "selected" : ""}>Domestic</option>
                </select>
              </div>
              <div><label class="field-label">Best Time to Visit</label><input class="field-control" name="bestTimeToVisit" value="${TPHStore.escapeHtml(editItem?.bestTimeToVisit || "")}" /></div>
              <div><label class="field-label">Linked Visa Slug (optional)</label><input class="field-control" name="visaSlug" value="${TPHStore.escapeHtml(editItem?.visaSlug || "")}" /></div>
            </div>
            <div class="form-grid form-grid-2">
              <div><label class="field-label">Cities (comma-sep)</label><input class="field-control" name="cities" value="${TPHStore.escapeHtml((editItem?.cities || []).join(", "))}" /></div>
              <div><label class="field-label">Poster Image URL or Upload Below</label><input class="field-control" name="image" value="${TPHStore.escapeHtml(editItem?.image || "assets/images/hero/hero-serenity.jpg")}" /></div>
            </div>
            <div><label class="field-label">Upload New Poster Image (JPG/PNG/WebP)</label><input class="field-control" type="file" name="posterFile" accept="image/jpeg,image/png,image/webp" /></div>
            <div><label class="field-label">Tagline</label><input class="field-control" name="tagline" value="${TPHStore.escapeHtml(editItem?.tagline || "")}" /></div>
            <div><label class="field-label">Description</label><textarea class="field-control" name="description" rows="2">${TPHStore.escapeHtml(editItem?.description || "")}</textarea></div>
            <div><label class="field-label">Popular Attractions (one per line)</label><textarea class="field-control" name="attractions" rows="3">${TPHStore.escapeHtml((editItem?.attractions || []).join("\n"))}</textarea></div>
            <div><label class="field-label">Curated Experiences (one per line)</label><textarea class="field-control" name="experiences" rows="3">${TPHStore.escapeHtml((editItem?.experiences || []).join("\n"))}</textarea></div>
            <div style="display:flex; gap:0.65rem;">
              <button type="submit" class="btn btn-primary btn-sm">Save Destination</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-cancel-edit">Cancel</button>
            </div>
          </form>
        `
            : ""
        }

        <div class="admin-list">
          ${items
            .map(
              (d, idx) => `
            <div class="admin-row">
              <div>
                <strong>${TPHStore.escapeHtml(d.name)}</strong> (${TPHStore.escapeHtml(d.country)})
                <span class="badge badge-teal" style="margin-left:0.4rem;">${TPHStore.escapeHtml(d.scope)}</span>
                <div style="font-size:0.78rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(d.tagline)}</div>
              </div>
              <div class="admin-row-actions">
                <button type="button" class="btn btn-outline btn-sm" data-edit-dest="${idx}">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-del-dest="${idx}">Delete</button>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function renderPackagesTab() {
    const items = state.packages || [];
    const editItem = state.editingIndex !== null ? items[state.editingIndex] : null;
    return `
      <div class="admin-panel" style="display:grid; gap:1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
          <h2 class="font-display" style="margin:0; color:var(--tph-teal);">Holiday Packages (${items.length})</h2>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-pkg">+ Add Package</button>
        </div>

        ${
          state.editingIndex !== null
            ? `
          <form id="pkg-edit-form" class="form-grid" style="padding:1.25rem; border:2px solid var(--tph-gold); border-radius:12px;">
            <h3 class="font-display" style="margin:0;">${editItem ? `Edit ${TPHStore.escapeHtml(editItem.name)}` : "Add Package"}</h3>
            <div class="form-grid form-grid-3">
              <div><label class="field-label">Package Name *</label><input class="field-control" name="name" required value="${TPHStore.escapeHtml(editItem?.name || "")}" /></div>
              <div><label class="field-label">Slug *</label><input class="field-control" name="slug" required value="${TPHStore.escapeHtml(editItem?.slug || "")}" /></div>
              <div><label class="field-label">Destination Slug *</label><input class="field-control" name="destinationSlug" required value="${TPHStore.escapeHtml(editItem?.destinationSlug || "")}" /></div>
            </div>
            <div class="form-grid form-grid-3">
              <div><label class="field-label">Destination Label</label><input class="field-control" name="destinationLabel" value="${TPHStore.escapeHtml(editItem?.destinationLabel || "")}" /></div>
              <div><label class="field-label">Duration</label><input class="field-control" name="duration" value="${TPHStore.escapeHtml(editItem?.duration || "6 Days / 5 Nights")}" /></div>
              <div><label class="field-label">Scope</label><select class="field-control" name="scope"><option value="international" ${editItem?.scope === "international" ? "selected" : ""}>International</option><option value="domestic" ${editItem?.scope === "domestic" ? "selected" : ""}>Domestic</option></select></div>
            </div>
            <div class="form-grid form-grid-3">
              <div><label class="field-label">Price Range Label</label><input class="field-control" name="priceRangeLabel" value="${TPHStore.escapeHtml(editItem?.priceRangeLabel || "₹00,000")}" /></div>
              <div><label class="field-label">Starting Price (INR number)</label><input class="field-control" type="number" name="startingPriceInr" value="${TPHStore.escapeHtml(editItem?.startingPriceInr || 0)}" /></div>
              <div><label class="field-label">Price Basis</label><input class="field-control" name="priceBasis" value="${TPHStore.escapeHtml(editItem?.priceBasis || "per adult")}" /></div>
            </div>
            <div class="form-grid form-grid-2">
              <div><label class="field-label">Poster Image Path</label><input class="field-control" name="image" value="${TPHStore.escapeHtml(editItem?.image || "assets/images/hero/hero-serenity.jpg")}" /></div>
              <div><label class="field-label">Upload Poster Image</label><input class="field-control" type="file" name="posterFile" accept="image/jpeg,image/png,image/webp" /></div>
            </div>
            <div><label class="field-label">Summary</label><textarea class="field-control" name="summary" rows="2">${TPHStore.escapeHtml(editItem?.summary || "")}</textarea></div>
            <div><label class="field-label">Inclusions (one per line)</label><textarea class="field-control" name="inclusions" rows="3">${TPHStore.escapeHtml((editItem?.inclusions || []).join("\n"))}</textarea></div>
            <div><label class="field-label">Exclusions (one per line)</label><textarea class="field-control" name="exclusions" rows="2">${TPHStore.escapeHtml((editItem?.exclusions || []).join("\n"))}</textarea></div>
            <label style="display:inline-flex; align-items:center; gap:0.5rem; font-size:0.86rem; font-weight:600;">
              <input type="checkbox" name="isFeatured" ${editItem?.isFeatured ? "checked" : ""} /> Featured on Homepage
            </label>
            <div style="display:flex; gap:0.65rem;">
              <button type="submit" class="btn btn-primary btn-sm">Save Package</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-cancel-edit">Cancel</button>
            </div>
          </form>
        `
            : ""
        }

        <div class="admin-list">
          ${items
            .map(
              (p, idx) => `
            <div class="admin-row">
              <div>
                <strong>${TPHStore.escapeHtml(p.name)}</strong>
                ${p.isFeatured ? `<span class="badge badge-gold" style="margin-left:0.4rem;">Featured</span>` : ""}
                <div style="font-size:0.78rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(p.duration)} &middot; ${TPHStore.escapeHtml(p.priceRangeLabel)}</div>
              </div>
              <div class="admin-row-actions">
                <button type="button" class="btn btn-outline btn-sm" data-edit-pkg="${idx}">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-del-pkg="${idx}">Delete</button>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function renderVideosTab() {
    const items = state.videos || [];
    const editItem = state.editingIndex !== null ? items[state.editingIndex] : null;
    return `
      <div class="admin-panel" style="display:grid; gap:1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
          <div>
            <h2 class="font-display" style="margin:0; color:var(--tph-teal);">Video Gallery (${items.length})</h2>
            <p style="margin:0.25rem 0 0; font-size:0.84rem; color:var(--tph-ink-muted);">Upload real MP4/WebM files for Hero, Destination Cards, and 9:16 Vertical Travel Reels, or link YouTube/Vimeo.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-video">+ Upload / Add Video</button>
        </div>

        ${
          state.editingIndex !== null
            ? `
          <form id="video-edit-form" class="form-grid" style="padding:1.25rem; border:2px solid var(--tph-gold); border-radius:12px;">
            <h3 class="font-display" style="margin:0;">${editItem ? `Edit Video: ${TPHStore.escapeHtml(editItem.title)}` : "Add Video"}</h3>
            <div class="form-grid form-grid-2">
              <div><label class="field-label">Title *</label><input class="field-control" name="title" required value="${TPHStore.escapeHtml(editItem?.title || "")}" /></div>
              <div>
                <label class="field-label">Placement</label>
                <select class="field-control" name="placement">
                  <option value="hero" ${editItem?.placement === "hero" ? "selected" : ""}>Homepage Hero Video</option>
                  <option value="destination" ${editItem?.placement === "destination" ? "selected" : ""}>Destination Card Video</option>
                  <option value="reel" ${editItem?.placement === "reel" ? "selected" : ""}>Vertical 9:16 Travel Reel</option>
                </select>
              </div>
            </div>
            <div class="form-grid form-grid-3">
              <div><label class="field-label">Destination Slug</label><input class="field-control" name="destinationSlug" value="${TPHStore.escapeHtml(editItem?.destinationSlug || "")}" placeholder="bali, dubai, manali..." /></div>
              <div><label class="field-label">Category</label><input class="field-control" name="category" value="${TPHStore.escapeHtml(editItem?.category || "international")}" /></div>
              <div><label class="field-label">Duration Label</label><input class="field-control" name="durationLabel" value="${TPHStore.escapeHtml(editItem?.durationLabel || "")}" placeholder="0:32" /></div>
            </div>
            <div><label class="field-label">Description</label><textarea class="field-control" name="description" rows="2">${TPHStore.escapeHtml(editItem?.description || "")}</textarea></div>
            <div class="form-grid form-grid-2">
              <div><label class="field-label">Upload MP4 / WebM / MOV Video File</label><input class="field-control" type="file" name="videoFile" accept="video/mp4,video/webm,video/quicktime" /></div>
              <div><label class="field-label">Upload Poster Thumbnail (JPG/PNG/WebP)</label><input class="field-control" type="file" name="posterFile" accept="image/jpeg,image/png,image/webp" /></div>
            </div>
            <div class="form-grid form-grid-2">
              <div><label class="field-label">Direct MP4 / CDN Video URL</label><input class="field-control" name="mp4Url" value="${TPHStore.escapeHtml(editItem?.mp4Url || "")}" placeholder="https://res.cloudinary.com/.../video.mp4" /></div>
              <div><label class="field-label">Or YouTube / Vimeo URL</label><input class="field-control" name="embedInput" value="${TPHStore.escapeHtml(editItem?.embedUrl || "")}" placeholder="https://youtube.com/watch?v=..." /></div>
            </div>
            <div><label class="field-label">Current Poster Path / URL</label><input class="field-control" name="posterUrl" value="${TPHStore.escapeHtml(editItem?.posterUrl || "assets/images/hero/hero-serenity.jpg")}" /></div>
            <label style="display:inline-flex; align-items:center; gap:0.5rem; font-size:0.86rem; font-weight:600;">
              <input type="checkbox" name="published" ${editItem ? (editItem.published ? "checked" : "") : "checked"} /> Published
            </label>
            <div style="display:flex; gap:0.65rem;">
              <button type="submit" class="btn btn-primary btn-sm">Save &amp; Upload Video</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-cancel-edit">Cancel</button>
            </div>
          </form>
        `
            : ""
        }

        <div class="admin-list">
          ${items
            .map(
              (v, idx) => `
            <div class="admin-row">
              <div>
                <strong>${TPHStore.escapeHtml(v.title)}</strong>
                <span class="badge badge-gold" style="margin-left:0.4rem;">${TPHStore.escapeHtml(v.placement)}</span>
                <span class="status-pill ${v.published ? "is-on" : "is-off"}" style="margin-left:0.4rem;">${v.published ? "Published" : "Draft"}</span>
                <div style="font-size:0.78rem; color:var(--tph-ink-muted); margin-top:0.2rem;">
                  ${v.mp4Url || v.webmUrl ? `File: ${TPHStore.escapeHtml(v.mp4Url || v.webmUrl)}` : v.embedUrl ? `Embed: ${TPHStore.escapeHtml(v.embedUrl)}` : "Poster only (awaiting video upload)"}
                </div>
              </div>
              <div class="admin-row-actions">
                <button type="button" class="btn btn-outline btn-sm" data-toggle-vid="${idx}">${v.published ? "Unpublish" : "Publish"}</button>
                <button type="button" class="btn btn-outline btn-sm" data-edit-vid="${idx}">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-del-vid="${idx}">Delete</button>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function renderBannersTab() {
    const items = state.banners || [];
    const editItem = state.editingIndex !== null ? items[state.editingIndex] : null;
    return `
      <div class="admin-panel" style="display:grid; gap:1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
          <h2 class="font-display" style="margin:0; color:var(--tph-teal);">Homepage Promotional Video Banners (${items.length})</h2>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-banner">+ Add Promo Banner</button>
        </div>

        ${
          state.editingIndex !== null
            ? `
          <form id="banner-edit-form" class="form-grid" style="padding:1.25rem; border:2px solid var(--tph-gold); border-radius:12px;">
            <h3 class="font-display" style="margin:0;">${editItem ? "Edit Promotional Banner" : "Add Promotional Banner"}</h3>
            <div class="form-grid form-grid-2">
              <div><label class="field-label">Eyebrow</label><input class="field-control" name="eyebrow" value="${TPHStore.escapeHtml(editItem?.eyebrow || "Promotional Spotlight")}" /></div>
              <div><label class="field-label">Title *</label><input class="field-control" name="title" required value="${TPHStore.escapeHtml(editItem?.title || "")}" /></div>
            </div>
            <div><label class="field-label">Description</label><textarea class="field-control" name="description" rows="2">${TPHStore.escapeHtml(editItem?.description || "")}</textarea></div>
            <div class="form-grid form-grid-2">
              <div><label class="field-label">Primary CTA Label</label><input class="field-control" name="ctaLabel" value="${TPHStore.escapeHtml(editItem?.ctaLabel || "Explore Packages")}" /></div>
              <div><label class="field-label">Primary CTA Link</label><input class="field-control" name="ctaHref" value="${TPHStore.escapeHtml(editItem?.ctaHref || "packages.html")}" /></div>
              <div><label class="field-label">Secondary CTA Label</label><input class="field-control" name="secondaryLabel" value="${TPHStore.escapeHtml(editItem?.secondaryLabel || "")}" /></div>
              <div><label class="field-label">Secondary CTA Link</label><input class="field-control" name="secondaryHref" value="${TPHStore.escapeHtml(editItem?.secondaryHref || "")}" /></div>
            </div>
            <div class="form-grid form-grid-2">
              <div><label class="field-label">Upload Background Video (MP4/WebM)</label><input class="field-control" type="file" name="videoFile" accept="video/mp4,video/webm,video/quicktime" /></div>
              <div><label class="field-label">Upload Poster Image</label><input class="field-control" type="file" name="posterFile" accept="image/jpeg,image/png,image/webp" /></div>
            </div>
            <label style="display:inline-flex; align-items:center; gap:0.5rem; font-size:0.86rem; font-weight:600;">
              <input type="checkbox" name="active" ${editItem ? (editItem.active ? "checked" : "") : "checked"} /> Active on Homepage
            </label>
            <div style="display:flex; gap:0.65rem;">
              <button type="submit" class="btn btn-primary btn-sm">Save Banner</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-cancel-edit">Cancel</button>
            </div>
          </form>
        `
            : ""
        }

        <div class="admin-list">
          ${items
            .map(
              (b, idx) => `
            <div class="admin-row">
              <div>
                <strong>${TPHStore.escapeHtml(b.title)}</strong>
                <span class="status-pill ${b.active ? "is-on" : "is-off"}" style="margin-left:0.4rem;">${b.active ? "Active" : "Hidden"}</span>
                <div style="font-size:0.78rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(b.description)}</div>
              </div>
              <div class="admin-row-actions">
                <button type="button" class="btn btn-outline btn-sm" data-toggle-banner="${idx}">${b.active ? "Hide" : "Show"}</button>
                <button type="button" class="btn btn-outline btn-sm" data-edit-banner="${idx}">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-del-banner="${idx}">Delete</button>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function renderReviewsTab() {
    const items = state.reviews || [];
    return `
      <div class="admin-panel" style="display:grid; gap:1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
          <h2 class="font-display" style="margin:0; color:var(--tph-teal);">Customer Testimonials &amp; Video Reviews (${items.length})</h2>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-review">+ Add Customer Video / Review</button>
        </div>

        ${
          state.editingIndex === -1
            ? `
          <form id="admin-review-form" class="form-grid" style="padding:1.25rem; border:2px solid var(--tph-gold); border-radius:12px;">
            <h3 class="font-display" style="margin:0;">Add Published Customer Testimonial</h3>
            <div class="form-grid form-grid-3">
              <div><label class="field-label">Customer Name *</label><input class="field-control" name="customerName" required /></div>
              <div><label class="field-label">Destination *</label><input class="field-control" name="destination" required placeholder="Bali, Dubai..." /></div>
              <div><label class="field-label">Rating</label><select class="field-control" name="rating"><option value="5">5 Stars</option><option value="4">4 Stars</option><option value="3">3 Stars</option></select></div>
            </div>
            <div><label class="field-label">Headline</label><input class="field-control" name="headline" required /></div>
            <div><label class="field-label">Quote / Review *</label><textarea class="field-control" name="quote" rows="2" required></textarea></div>
            <div class="form-grid form-grid-2">
              <div><label class="field-label">Customer Video (MP4/WebM)</label><input class="field-control" type="file" name="videoFile" accept="video/mp4,video/webm,video/quicktime" /></div>
              <div><label class="field-label">Poster Thumbnail</label><input class="field-control" type="file" name="posterFile" accept="image/jpeg,image/png,image/webp" /></div>
            </div>
            <div><label class="field-label">Or YouTube / Vimeo URL</label><input class="field-control" name="embedUrl" placeholder="https://youtube.com/..." /></div>
            <div style="display:flex; gap:0.65rem;">
              <button type="submit" class="btn btn-primary btn-sm">Publish Testimonial</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-cancel-edit">Cancel</button>
            </div>
          </form>
        `
            : ""
        }

        <div class="admin-list">
          ${items
            .map(
              (r) => `
            <div class="admin-row">
              <div>
                <strong>${TPHStore.escapeHtml(r.customerName)}</strong> &middot; ${TPHStore.escapeHtml(r.destination)}
                <span class="status-pill ${r.status === "published" ? "is-on" : "is-off"}" style="margin-left:0.4rem;">${TPHStore.escapeHtml(r.status)}</span>
                <div style="font-size:0.82rem; color:var(--tph-ink-muted); margin-top:0.2rem;">"${TPHStore.escapeHtml(r.quote)}"</div>
              </div>
              <div class="admin-row-actions">
                ${r.status !== "published" ? `<button type="button" class="btn btn-teal btn-sm" data-pub-rev="${TPHStore.escapeHtml(r.id)}">Publish</button>` : `<button type="button" class="btn btn-outline btn-sm" data-arch-rev="${TPHStore.escapeHtml(r.id)}">Archive</button>`}
                <button type="button" class="btn btn-danger btn-sm" data-del-rev="${TPHStore.escapeHtml(r.id)}">Delete</button>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function renderEnquiriesTab() {
    const items = state.enquiries || [];
    return `
      <div class="admin-panel" style="display:grid; gap:1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
          <h2 class="font-display" style="margin:0; color:var(--tph-teal);">Customer Enquiries (${items.length})</h2>
          <button type="button" class="btn btn-outline btn-sm" id="btn-refresh-enq">Refresh</button>
        </div>
        <div class="admin-list">
          ${
            !items.length
              ? `<p style="color:var(--tph-ink-muted);">No enquiries submitted yet.</p>`
              : items
                  .map(
                    (e) => `
              <div class="admin-row" style="align-items:flex-start;">
                <div style="display:grid; gap:0.25rem;">
                  <div>
                    <span class="badge badge-gold">${TPHStore.escapeHtml(e.referenceCode)}</span>
                    <strong style="margin-left:0.4rem;">${TPHStore.escapeHtml(e.customerName)}</strong>
                    <span style="font-size:0.78rem; color:var(--tph-ink-muted);">(${TPHStore.escapeHtml(e.source)})</span>
                  </div>
                  <div style="font-size:0.84rem;">
                    ${TPHStore.escapeHtml(e.phone)} &middot; ${TPHStore.escapeHtml(e.email)}
                    ${e.destination ? ` &middot; <strong>${TPHStore.escapeHtml(e.destination)}</strong>` : ""}
                    ${e.travelDates ? ` &middot; Dates: ${TPHStore.escapeHtml(e.travelDates)}` : ""}
                  </div>
                  ${e.notes ? `<div style="font-size:0.82rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(e.notes)}</div>` : ""}
                </div>
                <div class="admin-row-actions">
                  <select class="field-control" data-enq-status="${TPHStore.escapeHtml(e.id)}" style="width:auto; padding:0.35rem 0.6rem; font-size:0.78rem;">
                    ${["new", "contacted", "quoted", "confirmed", "archived"].map((s) => `<option value="${s}" ${e.status === s ? "selected" : ""}>${s}</option>`).join("")}
                  </select>
                  <a href="${TPHStore.buildWhatsAppUrl(`Hello ${e.customerName}, regarding your enquiry ${e.referenceCode} at The Peace Holidays...`, e.phone)}" target="_blank" rel="noopener noreferrer" class="btn btn-teal btn-sm">WhatsApp</a>
                  <button type="button" class="btn btn-danger btn-sm" data-del-enq="${TPHStore.escapeHtml(e.id)}">Delete</button>
                </div>
              </div>
            `
                  )
                  .join("")
          }
        </div>
      </div>
    `;
  }

  function renderSecurityTab() {
    if (state.envManaged) {
      return `
        <div class="admin-panel" style="max-width:540px;">
          <h2 class="font-display" style="margin:0 0 0.65rem; color:var(--tph-teal);">Vercel Environment Security</h2>
          <p style="margin:0; font-size:0.9rem; color:var(--tph-ink-muted);">
            Admin authentication is managed securely via server-side <strong>Environment Variables</strong> in your Vercel Project Settings. Update them in Vercel Settings &rarr; Environment Variables and redeploy.
          </p>
        </div>
      `;
    }
    return `
      <div class="admin-panel" style="max-width:480px;">
        <h2 class="font-display" style="margin:0 0 0.75rem; color:var(--tph-teal);">Update Admin Passphrase</h2>
        <form id="change-pass-form" class="form-grid">
          <div>
            <label class="field-label" for="new-admin-pass">New Passphrase (min 8 chars)</label>
            <input class="field-control" id="new-admin-pass" type="password" required minlength="8" />
          </div>
          <button type="submit" class="btn btn-primary btn-sm" style="justify-self:start;">Update Passphrase</button>
        </form>
      </div>
    `;
  }

  function render() {
    const root = document.getElementById("admin-root");
    if (!root) return;

    if (!state.authenticated) {
      root.innerHTML = renderAuthGate();
      document.getElementById("admin-auth-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const pw = document.getElementById("admin-pass-input").value;
        try {
          await apiJson("/api/auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode: state.configured ? "login" : "setup", password: pw }),
          });
          state.configured = true;
          state.authenticated = true;
          state.toast = null;
          await loadAllData();
          render();
        } catch (err) {
          showToast("err", err.message);
        }
      });
      return;
    }

    const tabs = [
      ["visas", "Visa Countries & Pricing"],
      ["destinations", "Destinations"],
      ["packages", "Packages"],
      ["videos", "Video Gallery"],
      ["banners", "Promo Banners"],
      ["reviews", "Testimonials"],
      ["enquiries", `Enquiries (${state.enquiries.length})`],
      ["security", "Security"],
    ];

    let tabHtml = "";
    if (state.activeTab === "visas") tabHtml = renderVisasTab();
    else if (state.activeTab === "destinations") tabHtml = renderDestinationsTab();
    else if (state.activeTab === "packages") tabHtml = renderPackagesTab();
    else if (state.activeTab === "videos") tabHtml = renderVideosTab();
    else if (state.activeTab === "banners") tabHtml = renderBannersTab();
    else if (state.activeTab === "reviews") tabHtml = renderReviewsTab();
    else if (state.activeTab === "enquiries") tabHtml = renderEnquiriesTab();
    else tabHtml = renderSecurityTab();

    root.innerHTML = `
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-end; gap:1rem;">
        <div>
          <p class="eyebrow">The Peace Holidays CMS</p>
          <h1 class="section-title" style="margin:0.2rem 0 0;">Operations &amp; Media Admin</h1>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="btn-admin-logout">Sign Out</button>
      </div>

      <div class="admin-tabs">
        ${tabs.map(([id, label]) => `<button type="button" class="admin-tab ${state.activeTab === id ? "is-active" : ""}" data-tab="${id}">${label}</button>`).join("")}
      </div>

      ${state.toast ? `<div class="admin-toast ${state.toast.type === "ok" ? "is-ok" : "is-err"}">${TPHStore.escapeHtml(state.toast.text)}</div>` : ""}
      ${tabHtml}
    `;

    bindEvents();
  }

  function bindEvents() {
    document.querySelectorAll("[data-tab]").forEach((b) => {
      b.addEventListener("click", () => {
        state.activeTab = b.dataset.tab;
        state.editingIndex = null;
        state.toast = null;
        render();
      });
    });

    document.getElementById("btn-admin-logout")?.addEventListener("click", async () => {
      await fetch("/api/auth", { method: "DELETE" });
      state.authenticated = false;
      render();
    });

    document.getElementById("btn-cancel-edit")?.addEventListener("click", () => {
      state.editingIndex = null;
      render();
    });

    // VISAS
    document.getElementById("btn-new-visa")?.addEventListener("click", () => {
      state.editingIndex = -1;
      render();
    });
    document.querySelectorAll("[data-edit-visa]").forEach((b) => {
      b.addEventListener("click", () => {
        state.editingIndex = Number(b.dataset.editVisa);
        render();
      });
    });
    document.querySelectorAll("[data-del-visa]").forEach((b) => {
      b.addEventListener("click", async () => {
        const idx = Number(b.dataset.delVisa);
        state.visas.countries.splice(idx, 1);
        await saveStore("visas", state.visas);
        showToast("ok", "Deleted visa country.");
      });
    });
    document.getElementById("visa-disclaimer-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      state.visas.authorityDisclaimer = document.getElementById("visa-disc-text").value.trim();
      await saveStore("visas", state.visas);
      showToast("ok", "Updated authority disclaimer.");
    });
    document.getElementById("visa-edit-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const entry = {
        slug: fd.get("slug").trim().toLowerCase(),
        country: fd.get("country").trim(),
        flag: fd.get("flag").trim() || "🏳️",
        isoCode: fd.get("isoCode").trim().toUpperCase(),
        region: fd.get("region").trim(),
        category: fd.get("category"),
        visaTypes: fd.get("visaTypes").split(",").map((s) => s.trim()).filter(Boolean),
        embassyFee: fd.get("embassyFee").trim(),
        vfsFee: fd.get("vfsFee").trim(),
        serviceCharge: fd.get("serviceCharge").trim(),
        sellingPrice: fd.get("sellingPrice").trim(),
        processingTime: fd.get("processingTime").trim(),
        stayAndValidity: fd.get("stayAndValidity").trim(),
        lastVerified: fd.get("lastVerified").trim(),
        summary: fd.get("summary").trim(),
        documents: fd.get("documents").split("\n").map((s) => s.trim()).filter(Boolean),
        workflowNotes: fd.get("workflowNotes").split("\n").map((s) => s.trim()).filter(Boolean),
      };
      if (state.editingIndex === -1) state.visas.countries.unshift(entry);
      else state.visas.countries[state.editingIndex] = entry;
      state.editingIndex = null;
      await saveStore("visas", state.visas);
      showToast("ok", `Saved visa details for ${entry.country}.`);
    });

    // DESTINATIONS
    document.getElementById("btn-new-dest")?.addEventListener("click", () => {
      state.editingIndex = -1;
      render();
    });
    document.querySelectorAll("[data-edit-dest]").forEach((b) => {
      b.addEventListener("click", () => {
        state.editingIndex = Number(b.dataset.editDest);
        render();
      });
    });
    document.querySelectorAll("[data-del-dest]").forEach((b) => {
      b.addEventListener("click", async () => {
        state.destinations.splice(Number(b.dataset.delDest), 1);
        await saveStore("destinations", state.destinations);
        showToast("ok", "Deleted destination.");
      });
    });
    document.getElementById("dest-edit-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const fd = new FormData(e.target);
        const posterFile = e.target.querySelector('[name="posterFile"]').files[0];
        const uploaded = await uploadMedia({ posterFile });
        const img = uploaded.posterUrl || fd.get("image").trim();
        const prev = state.editingIndex >= 0 ? state.destinations[state.editingIndex] : {};
        const entry = {
          ...prev,
          slug: fd.get("slug").trim().toLowerCase(),
          name: fd.get("name").trim(),
          country: fd.get("country").trim(),
          scope: fd.get("scope"),
          bestTimeToVisit: fd.get("bestTimeToVisit").trim(),
          visaSlug: fd.get("visaSlug").trim() || undefined,
          cities: fd.get("cities").split(",").map((s) => s.trim()).filter(Boolean),
          image: img,
          gallery: Array.from(new Set([img, ...(prev.gallery || [])])),
          tagline: fd.get("tagline").trim(),
          description: fd.get("description").trim(),
          attractions: fd.get("attractions").split("\n").map((s) => s.trim()).filter(Boolean),
          experiences: fd.get("experiences").split("\n").map((s) => s.trim()).filter(Boolean),
        };
        if (state.editingIndex === -1) state.destinations.unshift(entry);
        else state.destinations[state.editingIndex] = entry;
        state.editingIndex = null;
        await saveStore("destinations", state.destinations);
        showToast("ok", `Saved destination "${entry.name}".`);
      } catch (err) {
        showToast("err", err.message);
      }
    });

    // PACKAGES
    document.getElementById("btn-new-pkg")?.addEventListener("click", () => {
      state.editingIndex = -1;
      render();
    });
    document.querySelectorAll("[data-edit-pkg]").forEach((b) => {
      b.addEventListener("click", () => {
        state.editingIndex = Number(b.dataset.editPkg);
        render();
      });
    });
    document.querySelectorAll("[data-del-pkg]").forEach((b) => {
      b.addEventListener("click", async () => {
        state.packages.splice(Number(b.dataset.delPkg), 1);
        await saveStore("packages", state.packages);
        showToast("ok", "Deleted package.");
      });
    });
    document.getElementById("pkg-edit-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const fd = new FormData(e.target);
        const posterFile = e.target.querySelector('[name="posterFile"]').files[0];
        const uploaded = await uploadMedia({ posterFile });
        const prev = state.editingIndex >= 0 ? state.packages[state.editingIndex] : {};
        const entry = {
          ...prev,
          slug: fd.get("slug").trim().toLowerCase(),
          name: fd.get("name").trim(),
          destinationSlug: fd.get("destinationSlug").trim().toLowerCase(),
          destinationLabel: fd.get("destinationLabel").trim(),
          duration: fd.get("duration").trim(),
          scope: fd.get("scope"),
          priceRangeLabel: fd.get("priceRangeLabel").trim(),
          startingPriceInr: Number(fd.get("startingPriceInr") || 0),
          priceBasis: fd.get("priceBasis").trim(),
          image: uploaded.posterUrl || fd.get("image").trim(),
          summary: fd.get("summary").trim(),
          inclusions: fd.get("inclusions").split("\n").map((s) => s.trim()).filter(Boolean),
          exclusions: fd.get("exclusions").split("\n").map((s) => s.trim()).filter(Boolean),
          isFeatured: Boolean(fd.get("isFeatured")),
        };
        if (state.editingIndex === -1) state.packages.unshift(entry);
        else state.packages[state.editingIndex] = entry;
        state.editingIndex = null;
        await saveStore("packages", state.packages);
        showToast("ok", `Saved package "${entry.name}".`);
      } catch (err) {
        showToast("err", err.message);
      }
    });

    // VIDEOS
    document.getElementById("btn-new-video")?.addEventListener("click", () => {
      state.editingIndex = -1;
      render();
    });
    document.querySelectorAll("[data-edit-vid]").forEach((b) => {
      b.addEventListener("click", () => {
        state.editingIndex = Number(b.dataset.editVid);
        render();
      });
    });
    document.querySelectorAll("[data-toggle-vid]").forEach((b) => {
      b.addEventListener("click", async () => {
        const idx = Number(b.dataset.toggleVid);
        state.videos[idx].published = !state.videos[idx].published;
        await saveStore("videos", state.videos);
        showToast("ok", "Updated video visibility.");
      });
    });
    document.querySelectorAll("[data-del-vid]").forEach((b) => {
      b.addEventListener("click", async () => {
        state.videos.splice(Number(b.dataset.delVid), 1);
        await saveStore("videos", state.videos);
        showToast("ok", "Deleted video entry.");
      });
    });
    document.getElementById("video-edit-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const fd = new FormData(e.target);
        const videoFile = e.target.querySelector('[name="videoFile"]').files[0];
        const posterFile = e.target.querySelector('[name="posterFile"]').files[0];
        const uploaded = await uploadMedia({ videoFile, posterFile });
        const prev = state.editingIndex >= 0 ? state.videos[state.editingIndex] : {};
        const embedInput = fd.get("embedInput").trim();
        const entry = {
          ...prev,
          id: prev.id || `vid-${Date.now()}`,
          title: fd.get("title").trim(),
          placement: fd.get("placement"),
          destinationSlug: fd.get("destinationSlug").trim().toLowerCase(),
          category: fd.get("category").trim() || "international",
          durationLabel: fd.get("durationLabel").trim(),
          description: fd.get("description").trim(),
          sourceType: embedInput ? "embed" : "upload",
          embedInput: embedInput || undefined,
          embedUrl: embedInput ? embedInput : undefined,
          mp4Url: uploaded.mp4Url || (fd.get("mp4Url") || "").trim() || prev.mp4Url || "",
          webmUrl: uploaded.webmUrl || prev.webmUrl || "",
          posterUrl: uploaded.posterUrl || fd.get("posterUrl").trim() || "assets/images/hero/hero-serenity.jpg",
          published: Boolean(fd.get("published")),
        };
        if (state.editingIndex === -1) state.videos.push(entry);
        else state.videos[state.editingIndex] = entry;
        state.editingIndex = null;
        await saveStore("videos", state.videos);
        await loadAllData();
        showToast("ok", `Saved video "${entry.title}".`);
      } catch (err) {
        showToast("err", err.message);
      }
    });

    // BANNERS
    document.getElementById("btn-new-banner")?.addEventListener("click", () => {
      state.editingIndex = -1;
      render();
    });
    document.querySelectorAll("[data-edit-banner]").forEach((b) => {
      b.addEventListener("click", () => {
        state.editingIndex = Number(b.dataset.editBanner);
        render();
      });
    });
    document.querySelectorAll("[data-toggle-banner]").forEach((b) => {
      b.addEventListener("click", async () => {
        const idx = Number(b.dataset.toggleBanner);
        state.banners[idx].active = !state.banners[idx].active;
        await saveStore("banners", state.banners);
        showToast("ok", "Updated banner visibility.");
      });
    });
    document.querySelectorAll("[data-del-banner]").forEach((b) => {
      b.addEventListener("click", async () => {
        state.banners.splice(Number(b.dataset.delBanner), 1);
        await saveStore("banners", state.banners);
        showToast("ok", "Deleted promotional banner.");
      });
    });
    document.getElementById("banner-edit-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const fd = new FormData(e.target);
        const videoFile = e.target.querySelector('[name="videoFile"]').files[0];
        const posterFile = e.target.querySelector('[name="posterFile"]').files[0];
        const uploaded = await uploadMedia({ videoFile, posterFile });
        const prev = state.editingIndex >= 0 ? state.banners[state.editingIndex] : {};
        const entry = {
          ...prev,
          id: prev.id || `banner-${Date.now()}`,
          eyebrow: fd.get("eyebrow").trim(),
          title: fd.get("title").trim(),
          description: fd.get("description").trim(),
          ctaLabel: fd.get("ctaLabel").trim(),
          ctaHref: fd.get("ctaHref").trim(),
          secondaryLabel: fd.get("secondaryLabel").trim(),
          secondaryHref: fd.get("secondaryHref").trim(),
          mp4Url: uploaded.mp4Url || (fd.get("mp4Url") || "").trim() || prev.mp4Url || "",
          webmUrl: uploaded.webmUrl || prev.webmUrl || "",
          posterUrl: uploaded.posterUrl || prev.posterUrl || "assets/images/destinations/turkey.jpg",
          active: Boolean(fd.get("active")),
        };
        if (state.editingIndex === -1) state.banners.push(entry);
        else state.banners[state.editingIndex] = entry;
        state.editingIndex = null;
        await saveStore("banners", state.banners);
        showToast("ok", "Saved promotional banner.");
      } catch (err) {
        showToast("err", err.message);
      }
    });

    // REVIEWS
    document.getElementById("btn-new-review")?.addEventListener("click", () => {
      state.editingIndex = -1;
      render();
    });
    document.getElementById("admin-review-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const fd = new FormData(e.target);
        const videoFile = e.target.querySelector('[name="videoFile"]').files[0];
        const posterFile = e.target.querySelector('[name="posterFile"]').files[0];
        const uploaded = await uploadMedia({ videoFile, posterFile });
        const embedUrl = fd.get("embedUrl").trim();
        await apiJson("/api/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerName: fd.get("customerName"),
            destination: fd.get("destination"),
            rating: Number(fd.get("rating")),
            headline: fd.get("headline"),
            quote: fd.get("quote"),
            sourceType: uploaded.mp4Url || uploaded.webmUrl ? "upload" : embedUrl ? "embed" : "text",
            mp4Url: uploaded.mp4Url || "",
            webmUrl: uploaded.webmUrl || "",
            posterUrl: uploaded.posterUrl || "assets/images/hero/hero-serenity.jpg",
            embedUrl,
            status: "published",
            featured: true,
          }),
        });
        state.editingIndex = null;
        await loadAllData();
        showToast("ok", "Published customer testimonial.");
      } catch (err) {
        showToast("err", err.message);
      }
    });
    document.querySelectorAll("[data-pub-rev], [data-arch-rev]").forEach((b) => {
      b.addEventListener("click", async () => {
        const id = b.dataset.pubRev || b.dataset.archRev;
        const status = b.dataset.pubRev ? "published" : "archived";
        await apiJson("/api/reviews", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, status }),
        });
        await loadAllData();
        showToast("ok", `Marked testimonial as ${status}.`);
      });
    });
    document.querySelectorAll("[data-del-rev]").forEach((b) => {
      b.addEventListener("click", async () => {
        await apiJson(`/api/reviews?id=${encodeURIComponent(b.dataset.delRev)}`, { method: "DELETE" });
        await loadAllData();
        showToast("ok", "Deleted testimonial.");
      });
    });

    // ENQUIRIES
    document.getElementById("btn-refresh-enq")?.addEventListener("click", async () => {
      await loadAllData();
      showToast("ok", "Enquiries refreshed.");
    });
    document.querySelectorAll("[data-enq-status]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        await apiJson("/api/enquiries", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: sel.dataset.enqStatus, status: sel.value }),
        });
        await loadAllData();
        showToast("ok", "Updated enquiry status.");
      });
    });
    document.querySelectorAll("[data-del-enq]").forEach((b) => {
      b.addEventListener("click", async () => {
        await apiJson(`/api/enquiries?id=${encodeURIComponent(b.dataset.delEnq)}`, { method: "DELETE" });
        await loadAllData();
        showToast("ok", "Deleted enquiry.");
      });
    });

    // SECURITY
    document.getElementById("change-pass-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await apiJson("/api/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "change-password",
            newPassword: document.getElementById("new-admin-pass").value,
          }),
        });
        showToast("ok", "Admin passphrase updated.");
      } catch (err) {
        showToast("err", err.message);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    await TPHUI.initChrome();
    await checkAuth();
  });
})();
