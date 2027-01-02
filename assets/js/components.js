/* ==========================================================================
   THE PEACE HOLIDAYS — SHARED UI COMPONENTS (NAVBAR, FOOTER, FORMS, REVIEWS)
   ========================================================================== */

(function () {
  "use strict";

  const ARROW_SVG = `<svg class="btn-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;

  function activePage() {
    const seg = window.location.pathname.split("/").filter(Boolean).pop() || "index.html";
    const low = seg.toLowerCase();
    return low.endsWith(".html") ? low : `${low}.html`;
  }

  function renderHeader(company, destinations) {
    const mount = document.getElementById("site-header");
    if (!mount) return;

    const current = activePage();
    const isCurrent = (names) => (names.includes(current) ? "is-active" : "");

    const intl = (destinations || []).filter((d) => d.scope === "international").slice(0, 7);
    const dom = (destinations || []).filter((d) => d.scope === "domestic").slice(0, 7);

    mount.className = "site-header";
    mount.innerHTML = `
      <div class="utility-bar">
        <div class="container utility-bar-inner">
          <span class="utility-tagline">${TPHStore.escapeHtml(company.tagline)} &middot; Mumbai &bull; Gurugram &bull; Kuşadası (Turkey)</span>
          <div class="utility-links">
            <a href="${TPHStore.escapeHtml(company.primaryPhones[0].href)}">&#9742; ${TPHStore.escapeHtml(company.primaryPhones[0].display)}</a>
            <a href="mailto:${TPHStore.escapeHtml(company.email)}">&#9993; ${TPHStore.escapeHtml(company.email)}</a>
            <a href="visa.html" style="color:var(--tph-teal); font-weight:700;">Visa Desk</a>
            <a href="admin.html" style="color:var(--tph-gold-deep); font-weight:700;">Admin Console</a>
          </div>
        </div>
      </div>

      <div class="container nav-bar">
        <a href="index.html" class="brand-link" aria-label="${TPHStore.escapeHtml(company.brandName)} — ${TPHStore.escapeHtml(company.tagline)}">
          <span class="brand-logo-stage">
            <span class="brand-aura" aria-hidden="true"></span>
            <span class="brand-orbit-ring" aria-hidden="true">
              <span class="brand-orbit-plane">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>
              </span>
            </span>
            <img src="${TPHStore.escapeHtml(company.logos.badge)}" alt="${TPHStore.escapeHtml(company.brandName)} Logo" class="brand-logo-img" />
          </span>
          <span class="sr-only">${TPHStore.escapeHtml(company.brandName)} — ${TPHStore.escapeHtml(company.tagline)}</span>
        </a>

        <nav class="desktop-nav" aria-label="Main Navigation">
          <div class="nav-item">
            <a href="destinations.html" class="nav-link ${isCurrent(["destinations.html", "destination.html"])}">
              Destinations &#9662;
            </a>
            <div class="mega-panel">
              <div class="mega-grid">
                <div>
                  <p class="mega-heading">International</p>
                  <ul class="mega-list">
                    ${intl.map((d) => `<li><a href="destination.html?slug=${encodeURIComponent(d.slug)}">${TPHStore.escapeHtml(d.name)}</a></li>`).join("")}
                  </ul>
                </div>
                <div>
                  <p class="mega-heading">India Domestic</p>
                  <ul class="mega-list">
                    ${dom.map((d) => `<li><a href="destination.html?slug=${encodeURIComponent(d.slug)}">${TPHStore.escapeHtml(d.name)}</a></li>`).join("")}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div class="nav-item">
            <a href="packages.html" class="nav-link ${isCurrent(["packages.html", "package.html"])}">Packages</a>
          </div>

          <div class="nav-item">
            <a href="visa.html" class="nav-link ${isCurrent(["visa.html", "visa-country.html"])}">
              Visa Services &#9662;
            </a>
            <div class="mega-panel" style="width:360px;">
              <p class="mega-heading">Visa Categories</p>
              <ul class="mega-list">
                <li><a href="visa.html?category=e-visa">E-Visa Directory</a></li>
                <li><a href="visa.html?category=sticker-visa">Sticker Visa (Embassy / VFS)</a></li>
                <li><a href="visa.html?category=visa-on-arrival">Visa on Arrival (VOA / e-VOA)</a></li>
                <li><a href="visa.html?category=visa-free">Visa-Free Countries &amp; Permits</a></li>
              </ul>
            </div>
          </div>

          <div class="nav-item">
            <a href="services.html" class="nav-link ${isCurrent(["services.html"])}">Services</a>
          </div>
          <div class="nav-item">
            <a href="reviews.html" class="nav-link ${isCurrent(["reviews.html"])}">Experiences</a>
          </div>
          <div class="nav-item">
            <a href="about.html" class="nav-link ${isCurrent(["about.html"])}">About</a>
          </div>
          <div class="nav-item">
            <a href="contact.html" class="nav-link ${isCurrent(["contact.html"])}">Contact</a>
          </div>
        </nav>

        <div style="display:flex; align-items:center; gap:0.75rem;">
          <a href="${current === "index.html" ? "#book-your-trip" : "contact.html#enquiry-section"}" class="btn btn-primary nav-cta-desktop">
            Book Your Trip ${ARROW_SVG}
          </a>
          <button type="button" id="tph-mobile-open" class="mobile-menu-btn" aria-label="Open navigation menu" aria-expanded="false">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
          </button>
        </div>
      </div>
    `;

    // Mobile drawer
    let backdrop = document.getElementById("tph-mobile-backdrop");
    let drawer = document.getElementById("tph-mobile-drawer");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "tph-mobile-backdrop";
      backdrop.className = "mobile-drawer-backdrop";
      document.body.appendChild(backdrop);

      drawer = document.createElement("aside");
      drawer.id = "tph-mobile-drawer";
      drawer.className = "mobile-drawer";
      drawer.setAttribute("aria-label", "Mobile Navigation");
      document.body.appendChild(drawer);
    }

    drawer.innerHTML = `
      <div class="mobile-drawer-head">
        <a href="index.html" class="mobile-drawer-brand" aria-label="${TPHStore.escapeHtml(company.brandName)} Home">
          <img src="${TPHStore.escapeHtml(company.logos.badge)}" alt="${TPHStore.escapeHtml(company.brandName)} Logo" class="mobile-drawer-logo" />
        </a>
        <button type="button" id="tph-mobile-close" class="circle-btn" aria-label="Close navigation menu">&times;</button>
      </div>
      <div class="mobile-drawer-links">
        <a href="index.html" class="${isCurrent(["index.html"])}">Home <span>&rarr;</span></a>
        <a href="destinations.html" class="${isCurrent(["destinations.html", "destination.html"])}">Destinations <span>&rarr;</span></a>
        <a href="packages.html" class="${isCurrent(["packages.html", "package.html"])}">Holiday Packages <span>&rarr;</span></a>
        <a href="visa.html" class="${isCurrent(["visa.html", "visa-country.html"])}">Visa Services Portal <span>&rarr;</span></a>
        <a href="services.html" class="${isCurrent(["services.html"])}">Travel Services <span>&rarr;</span></a>
        <a href="reviews.html" class="${isCurrent(["reviews.html"])}">Customer Experiences <span>&rarr;</span></a>
        <a href="about.html" class="${isCurrent(["about.html"])}">About Us <span>&rarr;</span></a>
        <a href="contact.html" class="${isCurrent(["contact.html"])}">Contact &amp; Offices <span>&rarr;</span></a>
        <a href="admin.html" class="${isCurrent(["admin.html"])}">Admin Studio <span>&rarr;</span></a>
      </div>
      <div style="padding:0 1.25rem 1.5rem; display:grid; gap:0.65rem;">
        <a href="contact.html#enquiry-section" class="btn btn-primary" style="width:100%;">Book Your Trip ${ARROW_SVG}</a>
        <a href="${TPHStore.buildWhatsAppUrl("Hello The Peace Holidays! I would like travel / visa assistance.", company.whatsappNumber)}" target="_blank" rel="noopener noreferrer" class="btn btn-teal" style="width:100%;">Chat on WhatsApp</a>
      </div>
    `;

    const openBtn = document.getElementById("tph-mobile-open");
    const closeBtn = document.getElementById("tph-mobile-close");
    const toggleDrawer = (open) => {
      drawer.classList.toggle("is-open", open);
      backdrop.classList.toggle("is-open", open);
      document.body.style.overflow = open ? "hidden" : "";
      if (openBtn) openBtn.setAttribute("aria-expanded", open ? "true" : "false");
    };
    openBtn?.addEventListener("click", () => toggleDrawer(true));
    closeBtn?.addEventListener("click", () => toggleDrawer(false));
    backdrop.addEventListener("click", () => toggleDrawer(false));
  }

  function renderFooter(company) {
    const mount = document.getElementById("site-footer");
    if (!mount) return;

    mount.className = "site-footer";
    mount.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <a href="index.html" class="footer-logo-link" aria-label="${TPHStore.escapeHtml(company.brandName)} Home">
              <img src="${TPHStore.escapeHtml(company.logos.badge)}" alt="${TPHStore.escapeHtml(company.brandName)} Logo" class="footer-logo-img" />
            </a>
            <p style="font-size:0.86rem; color:var(--tph-ink-muted); margin:0 0 1rem; max-width:34ch;">
              End-to-end holiday planning, visa documentation, flights, hotels, cruises, and forex backed by our Mumbai, Gurugram, and Turkey teams.
            </p>
            <div style="font-size:0.84rem; display:grid; gap:0.4rem;">
              <a href="mailto:${TPHStore.escapeHtml(company.email)}" style="color:var(--tph-azure-deep); font-weight:700;">${TPHStore.escapeHtml(company.email)}</a>
              <div style="display:flex; flex-wrap:wrap; gap:0.35rem 0.65rem;">
                ${(company.primaryPhones || [])
                  .map(
                    (p) =>
                      `<a href="${TPHStore.escapeHtml(p.href)}" style="color:var(--tph-teal); font-weight:600; white-space:nowrap;">${TPHStore.escapeHtml(p.display)}</a>`
                  )
                  .join('<span style="color:var(--tph-gold-deep);" aria-hidden="true">&middot;</span>')}
              </div>
            </div>
          </div>

          <div>
            <h3 class="footer-heading">Explore</h3>
            <ul class="footer-links">
              <li><a href="destinations.html">Destinations</a></li>
              <li><a href="packages.html">Holiday Packages</a></li>
              <li><a href="services.html">Travel Services</a></li>
              <li><a href="reviews.html">Customer Experiences</a></li>
              <li><a href="about.html">About &amp; Founders</a></li>
              <li><a href="contact.html">Contact &amp; Offices</a></li>
            </ul>
          </div>

          <div>
            <h3 class="footer-heading">Visa Portal</h3>
            <ul class="footer-links">
              <li><a href="visa.html?category=e-visa">E-Visa Services</a></li>
              <li><a href="visa.html?category=sticker-visa">Sticker Visa Assistance</a></li>
              <li><a href="visa.html?category=visa-on-arrival">Visa on Arrival</a></li>
              <li><a href="visa.html?category=visa-free">Visa-Free Countries</a></li>
              <li><a href="privacy-policy.html">Privacy Policy</a></li>
              <li><a href="terms-conditions.html">Terms &amp; Conditions</a></li>
            </ul>
          </div>

          <div>
            <h3 class="footer-heading">Global Offices</h3>
            <div style="display:grid; gap:0.75rem; font-size:0.82rem;">
              ${company.offices
                .map(
                  (o) => `
                <div>
                  <strong style="color:var(--tph-teal); display:block;">${TPHStore.escapeHtml(o.label)}</strong>
                  <span style="color:var(--tph-ink-muted);">${TPHStore.escapeHtml(o.city)}, ${TPHStore.escapeHtml(o.country)} &middot; ${TPHStore.escapeHtml(o.phone)}</span>
                </div>`
                )
                .join("")}
            </div>
          </div>
        </div>

        <div class="footer-bottom">
          <span>&copy; ${new Date().getFullYear()} ${TPHStore.escapeHtml(company.brandName)}. All rights reserved.</span>
          <span>Visa processing times &amp; approvals are subject to respective Embassies &amp; Immigration Authorities.</span>
        </div>
      </div>
    `;

    // Floating WhatsApp button
    if (!document.getElementById("tph-whatsapp-float")) {
      const wa = document.createElement("a");
      wa.id = "tph-whatsapp-float";
      wa.className = "whatsapp-float";
      wa.href = TPHStore.buildWhatsAppUrl("Hello The Peace Holidays! I would like to enquire about a trip or visa.", company.whatsappNumber);
      wa.target = "_blank";
      wa.rel = "noopener noreferrer";
      wa.setAttribute("aria-label", "Chat on WhatsApp with The Peace Holidays");
      wa.innerHTML = `<span>WhatsApp Desk</span>`;
      document.body.appendChild(wa);
    }
  }

  function mountEnquiryForm(containerId, opts) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const o = opts || {};
    const isVisa = o.source === "visa-enquiry";

    el.innerHTML = `
      <div class="form-card">
        <p class="eyebrow">${TPHStore.escapeHtml(o.eyebrow || "Instant Consultation")}</p>
        <h3 class="font-display" style="margin:0.35rem 0 0; font-size:1.6rem; color:var(--tph-teal);">${TPHStore.escapeHtml(o.title || "Plan Your Journey")}</h3>
        <p style="margin:0.45rem 0 1.25rem; font-size:0.88rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(o.subtitle || "Share your details and our specialists will reach out with a structured itinerary or visa checklist.")}</p>

        <form class="form-grid" id="${containerId}-form" novalidate>
          <div class="form-grid form-grid-2">
            <div>
              <label class="field-label" for="${containerId}-name">Full Name *</label>
              <input class="field-control" id="${containerId}-name" name="customerName" type="text" required placeholder="e.g., Aarav Sharma" />
            </div>
            <div>
              <label class="field-label" for="${containerId}-phone">Phone / WhatsApp *</label>
              <input class="field-control" id="${containerId}-phone" name="phone" type="tel" required placeholder="+91 98XXXXXXXX" />
            </div>
          </div>

          <div class="form-grid form-grid-2">
            <div>
              <label class="field-label" for="${containerId}-email">Email Address *</label>
              <input class="field-control" id="${containerId}-email" name="email" type="email" required placeholder="you@example.com" />
            </div>
            <div>
              <label class="field-label" for="${containerId}-dest">${isVisa ? "Destination Country" : "Preferred Destination"}</label>
              <input class="field-control" id="${containerId}-dest" name="destination" type="text" value="${TPHStore.escapeHtml(o.defaultDestination || o.visaCountry || "")}" placeholder="e.g., Bali, Dubai, Schengen" />
            </div>
          </div>

          <div class="form-grid form-grid-3">
            <div>
              <label class="field-label" for="${containerId}-dates">Travel Dates</label>
              <input class="field-control" id="${containerId}-dates" name="travelDates" type="text" placeholder="e.g., Oct 2026 / Flexible" />
            </div>
            <div>
              <label class="field-label" for="${containerId}-adults">Travelers (Adults)</label>
              <input class="field-control" id="${containerId}-adults" name="adults" type="number" min="1" max="50" value="2" />
            </div>
            <div>
              <label class="field-label" for="${containerId}-${isVisa ? "vtype" : "budget"}">${isVisa ? "Visa Purpose" : "Budget Range"}</label>
              ${
                isVisa
                  ? `<select class="field-control" id="${containerId}-vtype" name="visaType">
                      <option value="Tourist">Tourist</option>
                      <option value="Business">Business</option>
                      <option value="Transit">Transit</option>
                    </select>`
                  : `<select class="field-control" id="${containerId}-budget" name="budgetRange">
                      <option value="Under ₹40,000 per person">Under ₹40,000 / person</option>
                      <option value="₹40,000 – ₹75,000 per person" selected>₹40,000 – ₹75,000 / person</option>
                      <option value="₹75,000 – ₹1,50,000 per person">₹75,000 – ₹1,50,000 / person</option>
                      <option value="₹1,50,000+ Luxury">₹1,50,000+ (Luxury)</option>
                      <option value="Flexible">Flexible / Advise Best</option>
                    </select>`
              }
            </div>
          </div>

          <div>
            <label class="field-label" for="${containerId}-notes">Requirements &amp; Notes</label>
            <textarea class="field-control" id="${containerId}-notes" name="notes" rows="3" placeholder="Hotel tier, departure city, special requests, or visa questions..."></textarea>
          </div>

          <div id="${containerId}-feedback" aria-live="polite"></div>

          <label style="display:flex; align-items:center; gap:0.55rem; font-size:0.82rem; color:var(--tph-ink-muted); cursor:pointer;">
            <input type="checkbox" id="${containerId}-open-wa" checked style="accent-color:var(--tph-azure); width:16px; height:16px;" />
            <span>Also forward complete query on WhatsApp (+91 81694 73039) &amp; Email (info@thepeaceholidays.com)</span>
          </label>

          <div style="display:flex; flex-wrap:wrap; gap:0.75rem; align-items:center;">
            <button type="submit" class="btn btn-primary" id="${containerId}-submit">
              <span>${TPHStore.escapeHtml(o.submitLabel || "Submit Enquiry")}</span> ${ARROW_SVG}
            </button>
            <a href="${TPHStore.buildWhatsAppUrl(o.whatsappPrompt || "Hello The Peace Holidays! I would like to discuss a travel / visa enquiry.")}" target="_blank" rel="noopener noreferrer" class="btn btn-outline">
              Direct WhatsApp Chat
            </a>
          </div>
        </form>
      </div>
    `;

    const form = document.getElementById(`${containerId}-form`);
    const feedback = document.getElementById(`${containerId}-feedback`);
    const submitBtn = document.getElementById(`${containerId}-submit`);

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      feedback.innerHTML = "";
      submitBtn.disabled = true;
      submitBtn.querySelector("span").textContent = "Submitting...";

      const fd = new FormData(form);
      const openWaOnSubmit = Boolean(document.getElementById(`${containerId}-open-wa`)?.checked);
      const cName = String(fd.get("customerName") || "").trim();
      const cPhone = String(fd.get("phone") || "").trim();
      const cEmail = String(fd.get("email") || "").trim();

      if (cName.length < 2 || cPhone.replace(/[^0-9+]/g, "").length < 7 || !cEmail.includes("@")) {
        feedback.innerHTML = `
          <div class="notice-box form-success-card" style="background:rgba(159,45,45,0.08); border-color:#9f2d2d; color:#7f2020;">
            <div>Please enter a valid full name, phone / WhatsApp number, and email address.</div>
          </div>
        `;
        submitBtn.disabled = false;
        submitBtn.querySelector("span").textContent = o.submitLabel || "Submit Enquiry";
        return;
      }

      const payload = {
        source: o.source || "custom-trip-planner",
        pageUrl: window.location.href,
        customerName: cName,
        phone: cPhone,
        email: cEmail,
        destination: fd.get("destination"),
        travelDates: fd.get("travelDates"),
        adults: Number(fd.get("adults") || 2),
        children: Number(fd.get("children") || 0),
        rooms: Number(fd.get("rooms") || 1),
        budgetRange: fd.get("budgetRange") || "",
        travelType: fd.get("travelType") || "",
        visaType: fd.get("visaType") || "",
        visaCountry: o.visaCountry || (isVisa ? fd.get("destination") : ""),
        packageSlug: o.packageSlug || "",
        serviceCategory: o.serviceCategory || "",
        notes: fd.get("notes"),
      };

      // Reserve tab synchronously on click so browser popup blockers don't block WhatsApp handoff
      let waTab = null;
      if (openWaOnSubmit) {
        try {
          waTab = window.open("", "tph_wa_desk");
          if (waTab && waTab.document) {
            waTab.document.title = "Opening WhatsApp — The Peace Holidays";
            waTab.document.body.innerHTML = "<p style='font-family:sans-serif;padding:24px;color:#0b2c42;'>Preparing your enquiry for WhatsApp...</p>";
          }
        } catch {
          waTab = null;
        }
      }

      try {
        const rec = await TPHStore.submitEnquiry(payload);
        const meta = rec._meta || {};
        const notif = meta.notifications || {};
        const deliveredParts = [];
        if (notif.emailSent) deliveredParts.push("Email Sent");
        if (notif.whatsappSent) deliveredParts.push("WhatsApp Sent");
        if (notif.webhookSent) deliveredParts.push("Webhook Sent");
        if (meta.savedToDb) deliveredParts.push("Saved in Admin");
        const statusText = deliveredParts.length
          ? deliveredParts.join(" · ")
          : "Confirmed — Forwarding to WhatsApp & Email Desk";

        const waLines = [
          "*New Query — The Peace Holidays*",
          `Ref: ${rec.referenceCode}`,
          `Source: ${payload.source}`,
          `Name: ${payload.customerName}`,
          `Phone: ${payload.phone}`,
          `Email: ${payload.email}`,
          payload.destination ? `Destination: ${payload.destination}` : "",
          payload.packageSlug ? `Package: ${payload.packageSlug}` : "",
          payload.visaCountry ? `Visa Country: ${payload.visaCountry}` : "",
          payload.visaType ? `Visa Purpose: ${payload.visaType}` : "",
          payload.serviceCategory ? `Service: ${payload.serviceCategory}` : "",
          payload.travelDates ? `Travel Dates: ${payload.travelDates}` : "",
          `Adults: ${payload.adults}`,
          payload.children ? `Children: ${payload.children}` : "",
          payload.rooms > 1 ? `Rooms: ${payload.rooms}` : "",
          payload.budgetRange ? `Budget: ${payload.budgetRange}` : "",
          payload.notes ? `Message: ${payload.notes}` : "",
          `Page: ${payload.pageUrl}`,
        ].filter(Boolean).join("\n");
        const waUrl = TPHStore.buildWhatsAppUrl(waLines);
        const mailSubject = `Travel Enquiry ${rec.referenceCode} - ${payload.customerName}`;
        const mailHref = `mailto:info@thepeaceholidays.com?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(waLines)}`;

        if (waTab) {
          if (notif.whatsappSent) {
            try { waTab.close(); } catch {}
          } else {
            try { waTab.location.replace(waUrl); } catch {}
          }
        }

        feedback.innerHTML = `
          <div class="boarding-pass-ticket">
            <div class="boarding-pass-head">
              <div>
                <div style="font-size:0.65rem; letter-spacing:0.18em; text-transform:uppercase; color:var(--tph-gold); font-weight:700;">The Peace Holidays &middot; Boarding Pass</div>
                <strong class="font-display" style="font-size:1.15rem;">Enquiry Confirmed</strong>
              </div>
              <span class="badge badge-gold">${TPHStore.escapeHtml(rec.referenceCode)}</span>
            </div>
            <div class="boarding-pass-body">
              <div class="boarding-pass-meta">
                <div><span class="visa-fee-label">Traveler</span><strong>${TPHStore.escapeHtml(payload.customerName)}</strong></div>
                <div><span class="visa-fee-label">Destination</span><strong>${TPHStore.escapeHtml(payload.destination || "Custom Trip")}</strong></div>
                <div><span class="visa-fee-label">Travel Dates</span><strong>${TPHStore.escapeHtml(payload.travelDates || "Flexible")}</strong></div>
                <div><span class="visa-fee-label">Delivery Status</span><strong style="color:var(--tph-azure-deep);">${TPHStore.escapeHtml(statusText)}</strong></div>
              </div>
              <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.75rem;">
                <span style="font-size:0.82rem; color:var(--tph-ink-muted);">All details packaged for Email (info@thepeaceholidays.com) &amp; Team WhatsApp Desks (+91 81694 73039, +91 77180 20703, +91 95941 41969).</span>
                <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
                  <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-teal btn-sm">WhatsApp Desk 1 &rarr;</a>
                  <a href="${TPHStore.buildWhatsAppUrl(waLines, "917718020703")}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Desk 2 (&hellip;20703)</a>
                  <a href="${TPHStore.buildWhatsAppUrl(waLines, "919594141969")}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Desk 3 (&hellip;41969)</a>
                  <a href="${mailHref}" class="btn btn-outline btn-sm">Open Email Copy</a>
                </div>
              </div>
            </div>
          </div>
        `;
        form.reset();
      } catch (err) {
        if (waTab) {
          try { waTab.close(); } catch {}
        }
        feedback.innerHTML = `
          <div class="notice-box form-success-card" style="background:rgba(159,45,45,0.08); border-color:#9f2d2d; color:#7f2020;">
            <div>${TPHStore.escapeHtml(err.message || "Unable to submit right now.")}</div>
          </div>
        `;
      } finally {
        submitBtn.disabled = false;
        submitBtn.querySelector("span").textContent = o.submitLabel || "Submit Enquiry";
      }
    });
  }

  async function initChrome() {
    // Immediate render from fallback so Header & Footer appear without delay
    if (window.TPH_FALLBACK && window.TPH_FALLBACK.company) {
      renderHeader(window.TPH_FALLBACK.company, window.TPH_FALLBACK.destinations || []);
      renderFooter(window.TPH_FALLBACK.company);
    }

    try {
      const [company, destinations] = await Promise.all([
        TPHStore.fetchStore("company"),
        TPHStore.fetchStore("destinations"),
      ]);
      renderHeader(company, destinations);
      renderFooter(company);
      return { company, destinations };
    } catch {
      if (window.TPH_FALLBACK && window.TPH_FALLBACK.company) {
        return {
          company: window.TPH_FALLBACK.company,
          destinations: window.TPH_FALLBACK.destinations || [],
        };
      }
      return null;
    }
  }

  function ensureReviewModal() {
    let modal = document.getElementById("tph-global-review-modal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "tph-global-review-modal";
    modal.className = "modal-backdrop";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-hidden", "true");
    modal.innerHTML = `
      <div class="modal-dialog" style="max-width:640px; padding:1.75rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:1rem; margin-bottom:1rem;">
          <div>
            <p class="eyebrow">Share Your Experience</p>
            <h2 class="font-display" style="margin:0.2rem 0 0; font-size:1.5rem; color:var(--tph-teal);">Write or Upload a Client Review</h2>
          </div>
          <button type="button" id="tph-rev-modal-close" class="circle-btn" aria-label="Close review modal">&times;</button>
        </div>

        <form id="tph-global-review-form" class="form-grid">
          <div class="form-grid form-grid-2">
            <div>
              <label class="field-label" for="g-rev-name">Your Name *</label>
              <input class="field-control" id="g-rev-name" required type="text" placeholder="e.g., Priya Nair" />
            </div>
            <div>
              <label class="field-label" for="g-rev-dest">Destination / Visa *</label>
              <input class="field-control" id="g-rev-dest" required type="text" placeholder="e.g., Bali, Dubai, Schengen Visa" />
            </div>
          </div>

          <div class="form-grid form-grid-2">
            <div>
              <span class="field-label">Your Star Rating *</span>
              <div id="g-rev-stars" style="display:flex; gap:0.35rem; align-items:center; padding-top:0.2rem;">
                ${[1, 2, 3, 4, 5]
                  .map(
                    (n) =>
                      `<button type="button" class="pill-btn" data-star="${n}" aria-label="${n} star" style="padding:0.38rem 0.65rem; font-size:1rem; color:var(--tph-gold-deep);">&#9733;</button>`
                  )
                  .join("")}
              </div>
              <input type="hidden" id="g-rev-rating" value="5" />
            </div>
            <div>
              <label class="field-label" for="g-rev-type">Trip / Service Type</label>
              <select class="field-control" id="g-rev-type">
                <option value="Family Holiday">Family Holiday</option>
                <option value="Honeymoon">Honeymoon</option>
                <option value="Luxury Escape">Luxury Escape</option>
                <option value="Visa Assistance">Visa Assistance</option>
                <option value="Group / Corporate">Group / Corporate</option>
              </select>
            </div>
          </div>

          <div>
            <label class="field-label" for="g-rev-headline">Review Headline</label>
            <input class="field-control" id="g-rev-headline" type="text" placeholder="e.g., Smooth Bali itinerary &amp; punctual transfers!" />
          </div>

          <div>
            <label class="field-label" for="g-rev-quote">Your Experience *</label>
            <textarea class="field-control" id="g-rev-quote" rows="3" required minlength="10" placeholder="Share how The Peace Holidays helped plan your trip or visa..."></textarea>
          </div>

          <div class="form-grid form-grid-2">
            <div>
              <label class="field-label" for="g-rev-video">Upload Video Testimonial (Optional)</label>
              <input class="field-control" id="g-rev-video" type="file" accept="video/mp4,video/webm,video/quicktime" />
            </div>
            <div>
              <label class="field-label" for="g-rev-poster">Upload Trip Photo (Optional)</label>
              <input class="field-control" id="g-rev-poster" type="file" accept="image/jpeg,image/png,image/webp" />
            </div>
          </div>

          <div>
            <label class="field-label" for="g-rev-embed">Or YouTube / Vimeo Video Link (Optional)</label>
            <input class="field-control" id="g-rev-embed" type="url" placeholder="https://youtube.com/watch?v=..." />
          </div>

          <div id="g-rev-feedback" aria-live="polite"></div>

          <button type="submit" class="btn btn-primary" id="g-rev-submit">
            <span>Submit Review</span> ${ARROW_SVG}
          </button>
        </form>
      </div>
    `;
    document.body.appendChild(modal);

    const closeModal = () => {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    };
    modal.querySelector("#tph-rev-modal-close").addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
    });

    const starBtns = modal.querySelectorAll("[data-star]");
    const ratingInput = modal.querySelector("#g-rev-rating");
    const paintStars = (val) => {
      ratingInput.value = String(val);
      starBtns.forEach((b) => {
        const s = Number(b.dataset.star);
        b.classList.toggle("is-active", s <= val);
      });
    };
    paintStars(5);
    starBtns.forEach((b) => b.addEventListener("click", () => paintStars(Number(b.dataset.star))));

    const form = modal.querySelector("#tph-global-review-form");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = modal.querySelector("#g-rev-submit");
      const fb = modal.querySelector("#g-rev-feedback");
      btn.disabled = true;
      btn.querySelector("span").textContent = "Submitting...";
      fb.innerHTML = "";

      try {
        let mp4Url = "";
        let webmUrl = "";
        let posterUrl = "";
        const videoFile = modal.querySelector("#g-rev-video").files[0];
        const posterFile = modal.querySelector("#g-rev-poster").files[0];

        if (videoFile) {
          const uploadedUrl = await TPHStore.uploadMediaFile(videoFile, { purpose: "review", resourceType: "video" });
          if (uploadedUrl && uploadedUrl.toLowerCase().includes(".webm")) webmUrl = uploadedUrl;
          else if (uploadedUrl) mp4Url = uploadedUrl;
        }
        if (posterFile) {
          posterUrl = (await TPHStore.uploadMediaFile(posterFile, { purpose: "review", resourceType: "image" })) || "";
        }

        const embedUrl = modal.querySelector("#g-rev-embed").value.trim();
        const res = await fetch("/api/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerName: modal.querySelector("#g-rev-name").value,
            destination: modal.querySelector("#g-rev-dest").value,
            tripType: modal.querySelector("#g-rev-type").value,
            rating: Number(ratingInput.value),
            headline: modal.querySelector("#g-rev-headline").value,
            quote: modal.querySelector("#g-rev-quote").value,
            sourceType: mp4Url || webmUrl ? "upload" : embedUrl ? "embed" : "text",
            mp4Url,
            webmUrl,
            posterUrl: posterUrl || undefined,
            embedUrl,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Unable to submit review.");
        const revWaText = [
          "*New Client Review — The Peace Holidays*",
          `Ref: ${data.review?.referenceCode || "REV"}`,
          `Customer: ${modal.querySelector("#g-rev-name").value}`,
          `Destination / Visa: ${modal.querySelector("#g-rev-dest").value}`,
          `Trip Type: ${modal.querySelector("#g-rev-type").value}`,
          `Rating: ${ratingInput.value}/5`,
          `Headline: ${modal.querySelector("#g-rev-headline").value || "-"}`,
          `Quote: ${modal.querySelector("#g-rev-quote").value}`,
        ].join("\n");
        fb.innerHTML = `
          <div class="notice-box form-success-card" style="background:rgba(21,138,200,0.08); border-color:var(--tph-azure); flex-wrap:wrap; justify-content:space-between; align-items:center;">
            <div>
              <strong style="display:block; color:var(--tph-teal);">Thank you! Review Received (${TPHStore.escapeHtml(data.review?.referenceCode || "REV")})</strong>
              <span style="font-size:0.83rem;">Submitted for approval &amp; forwarded to our team.</span>
            </div>
            <a href="${TPHStore.buildWhatsAppUrl(revWaText)}" target="_blank" rel="noopener noreferrer" class="btn btn-teal btn-sm">Share on WhatsApp &rarr;</a>
          </div>
        `;
        form.reset();
        paintStars(5);
      } catch (err) {
        fb.innerHTML = `<div class="notice-box" style="border-color:#9f2d2d; color:#7f2020;">${TPHStore.escapeHtml(err.message)}</div>`;
      } finally {
        btn.disabled = false;
        btn.querySelector("span").textContent = "Submit Review";
      }
    });

    return modal;
  }

  function openReviewModal() {
    const modal = ensureReviewModal();
    document.body.style.overflow = "hidden";
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }

  window.TPHUI = {
    ARROW_SVG,
    initChrome,
    mountEnquiryForm,
    openReviewModal,
  };
})();
