/* ==========================================================================
   THE PEACE HOLIDAYS — ABOUT & CONTACT PAGE HYDRATION
   ========================================================================== */

(function () {
  "use strict";

  async function initAbout() {
    const chrome = await TPHUI.initChrome();
    const company = chrome ? chrome.company : await TPHStore.fetchStore("company");
    const root = document.getElementById("about-content-root");
    if (!root || !company) return;

    root.innerHTML = `
      <div class="grid-2" style="align-items:center;">
        <div data-reveal="fade-left">
          <p class="eyebrow">Our Philosophy</p>
          <h2 class="section-title">Luxury Lies in Effortless Planning</h2>
          <p style="color:var(--tph-ink-muted); margin-top:0.85rem;">
            The Peace Holidays is a Mumbai-based travel company dedicated to crafting seamless, stress-free journeys across India and worldwide. Having assisted 4,000+ travelers, we manage flights, hotels, visas, trains, cruises, passport support, and forex under one roof.
          </p>
          <div style="margin-top:1.25rem; display:flex; gap:0.75rem; flex-wrap:wrap;">
            <a href="packages.html" class="btn btn-teal">Explore Packages</a>
            <a href="visa.html" class="btn btn-outline">Visa Services Portal</a>
          </div>
        </div>
        <div class="card" style="padding:1.75rem; background:linear-gradient(135deg, #fffcf4 0%, #eaf6fd 100%);" data-reveal="fade-right">
          <img src="${TPHStore.escapeHtml(company.logos.badge)}" alt="The Peace Holidays Emblem" style="max-height:230px; width:100%; object-fit:contain; filter:drop-shadow(0 12px 24px rgba(11,44,66,0.16));" />
        </div>
      </div>

      <div>
        <p class="eyebrow">Leadership</p>
        <h2 class="section-title">Meet the Founders</h2>
        <div class="grid-2" style="margin-top:1.25rem;">
          ${company.founders
            .map(
              (f) => `
            <div class="card card-lift founder-card" style="padding:1.5rem;" data-reveal>
              <div class="founder-layout">
                <div class="founder-portrait-frame founder-portrait-frame--lg">
                  ${
                    f.photo
                      ? `<img src="${TPHStore.escapeHtml(f.photo)}" alt="${TPHStore.escapeHtml(f.name)}" loading="lazy" class="founder-portrait-img" />`
                      : `<div class="founder-fallback-badge">${TPHStore.escapeHtml(f.initials)}</div>`
                  }
                </div>
                <div style="flex:1; min-width:0;">
                  <h3 class="font-display" style="margin:0; font-size:1.35rem; color:var(--tph-teal);">${TPHStore.escapeHtml(f.name)}</h3>
                  <span style="font-size:0.78rem; color:var(--tph-gold-deep); font-weight:700; display:block; margin-top:0.2rem;">${TPHStore.escapeHtml(f.role)}</span>
                  ${f.experience ? `<span style="font-size:0.74rem; color:var(--tph-ink-muted); display:block; margin-top:0.15rem;">${TPHStore.escapeHtml(f.experience)}</span>` : ""}
                  <p style="margin:0.85rem 0 0; font-size:0.9rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(f.bio)}</p>
                </div>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>

      <div>
        <p class="eyebrow">Why Choose Us &amp; Our Promise</p>
        <h2 class="section-title">Where Luxury Meets Peace</h2>
        ${
          Array.isArray(company.ourPromise) && company.ourPromise.length
            ? `<div class="notice-box" style="margin-top:1.1rem; flex-wrap:wrap; align-items:center;">
                <strong>Our Promise:</strong>
                <span>${company.ourPromise.map((p) => TPHStore.escapeHtml(p)).join(" &middot; ")}</span>
              </div>`
            : ""
        }
        <div class="grid-2" style="margin-top:1.25rem;">
          ${company.whyChooseUs
            .map(
              (w) => `
            <div class="card" style="padding:1.35rem;" data-reveal>
              <h3 class="font-display" style="margin:0 0 0.4rem; font-size:1.2rem; color:var(--tph-teal);">${TPHStore.escapeHtml(w.title)}</h3>
              <p style="margin:0; font-size:0.88rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(w.description)}</p>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `;
    TPHMotion.refresh(document);
  }

  async function initContact() {
    const chrome = await TPHUI.initChrome();
    const company = chrome ? chrome.company : await TPHStore.fetchStore("company");
    const officesEl = document.getElementById("contact-offices-grid");
    if (officesEl && company?.offices) {
      const quickBar = `
        <div class="card" style="grid-column:1 / -1; padding:1.35rem 1.5rem; background:linear-gradient(135deg, var(--tph-ivory) 0%, var(--tph-sky-soft) 100%); display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:1rem;">
          <div>
            <span class="eyebrow">Direct Call, Email &amp; WhatsApp</span>
            <div style="display:flex; flex-wrap:wrap; gap:0.55rem 1.15rem; margin-top:0.45rem; align-items:center;">
              <a href="mailto:${TPHStore.escapeHtml(company.email)}" style="font-weight:700; color:var(--tph-azure-deep);">${TPHStore.escapeHtml(company.email)}</a>
              ${(company.primaryPhones || [])
                .map(
                  (p) =>
                    `<a href="${TPHStore.escapeHtml(p.href)}" style="font-weight:700; color:var(--tph-teal); white-space:nowrap;">&#9742; ${TPHStore.escapeHtml(p.display)}</a>`
                )
                .join("")}
            </div>
          </div>
          <a href="${TPHStore.buildWhatsAppUrl("Hello The Peace Holidays! I would like to connect for a trip or visa enquiry.", company.whatsappNumber)}" target="_blank" rel="noopener noreferrer" class="btn btn-teal btn-sm">Chat on WhatsApp &rarr;</a>
        </div>
      `;

      const renderPhoneLinks = (phoneText) =>
        String(phoneText || "")
          .split("/")
          .map((part) => part.trim())
          .filter(Boolean)
          .map((num) => {
            const digits = num.replace(/[^0-9+]/g, "");
            return `<a href="tel:${TPHStore.escapeHtml(digits)}" style="font-weight:700; color:var(--tph-teal);">${TPHStore.escapeHtml(num)}</a>`;
          })
          .join(' <span style="color:var(--tph-gold-deep);">/</span> ');

      officesEl.innerHTML =
        quickBar +
        company.offices
          .map(
            (o) => `
          <div class="card" style="padding:1.5rem; justify-content:space-between;" data-reveal>
            <div>
              <span class="badge badge-teal">${TPHStore.escapeHtml(o.country)}</span>
              <h2 class="font-display" style="margin:0.7rem 0 0.5rem; font-size:1.4rem; color:var(--tph-teal);">${TPHStore.escapeHtml(o.label)}</h2>
              <p style="margin:0; font-size:0.88rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(o.address)}</p>
            </div>
            <div style="margin-top:1.1rem; padding-top:0.85rem; border-top:1px solid var(--tph-border);">
              <div style="display:flex; flex-wrap:wrap; gap:0.35rem; align-items:center;">${renderPhoneLinks(o.phone)}</div>
              <span style="font-size:0.78rem; color:var(--tph-ink-muted); display:block; margin-top:0.25rem;">${TPHStore.escapeHtml(o.hours)}</span>
            </div>
          </div>
        `
          )
          .join("");
    }

    TPHUI.mountEnquiryForm("enquiry-section", {
      source: "contact-enquiry",
      eyebrow: "Write to Us",
      title: "Send Us a Message or Custom Trip Request",
      submitLabel: "Send Message",
    });

    TPHMotion.refresh(document);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const seg = (window.location.pathname.split("/").filter(Boolean).pop() || "").toLowerCase().replace(/\.html$/, "");
    if (seg === "about") initAbout();
    else if (seg === "contact") initContact();
  });
})();
