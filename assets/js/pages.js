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
            The Peace Holidays is a Mumbai-based travel company dedicated to crafting seamless, stress-free journeys across India and worldwide. Having assisted 2,000+ travelers, we manage flights, hotels, visas, trains, cruises, passport support, and forex under one roof.
          </p>
          <div style="margin-top:1.25rem; display:flex; gap:0.75rem; flex-wrap:wrap;">
            <a href="packages.html" class="btn btn-teal">Explore Packages</a>
            <a href="visa.html" class="btn btn-outline">Visa Services Portal</a>
          </div>
        </div>
        <div class="card" style="padding:1.75rem;" data-reveal="fade-right">
          <img src="${TPHStore.escapeHtml(company.logos.wordmark)}" alt="The Peace Holidays Brand" style="max-height:220px; width:100%; object-fit:contain;" />
        </div>
      </div>

      <div>
        <p class="eyebrow">Leadership</p>
        <h2 class="section-title">Meet the Founders</h2>
        <div class="grid-2" style="margin-top:1.25rem;">
          ${company.founders
            .map(
              (f) => `
            <div class="card card-lift" style="padding:1.5rem;" data-reveal>
              <div style="display:flex; align-items:center; gap:1rem;">
                ${
                  f.photo
                    ? `<img src="${TPHStore.escapeHtml(f.photo)}" alt="${TPHStore.escapeHtml(f.name)}" loading="lazy" style="width:84px; height:84px; flex-shrink:0; border-radius:50%; object-fit:cover; object-position:center 15%; border:2.5px solid var(--tph-gold); box-shadow:var(--tph-shadow-sm);" />`
                    : `<div style="width:64px; height:64px; flex-shrink:0; border-radius:50%; background:var(--tph-azure); color:#fff; display:flex; align-items:center; justify-content:center; font-family:var(--font-display); font-size:1.3rem; font-weight:700;">${TPHStore.escapeHtml(f.initials)}</div>`
                }
                <div>
                  <h3 class="font-display" style="margin:0; color:var(--tph-teal);">${TPHStore.escapeHtml(f.name)}</h3>
                  <span style="font-size:0.78rem; color:var(--tph-gold-deep); font-weight:700; display:block; margin-top:0.15rem;">${TPHStore.escapeHtml(f.role)}</span>
                  ${f.experience ? `<span style="font-size:0.74rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(f.experience)}</span>` : ""}
                </div>
              </div>
              <p style="margin:0.95rem 0 0; font-size:0.9rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(f.bio)}</p>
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
      officesEl.innerHTML = company.offices
        .map(
          (o) => `
          <div class="card" style="padding:1.5rem; justify-content:space-between;" data-reveal>
            <div>
              <span class="badge badge-teal">${TPHStore.escapeHtml(o.country)}</span>
              <h2 class="font-display" style="margin:0.7rem 0 0.5rem; font-size:1.4rem; color:var(--tph-teal);">${TPHStore.escapeHtml(o.label)}</h2>
              <p style="margin:0; font-size:0.88rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(o.address)}</p>
            </div>
            <div style="margin-top:1.1rem; padding-top:0.85rem; border-top:1px solid var(--tph-border);">
              <a href="${TPHStore.escapeHtml(o.phoneHref)}" style="font-weight:700; color:var(--tph-teal); display:block;">${TPHStore.escapeHtml(o.phone)}</a>
              <span style="font-size:0.78rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(o.hours)}</span>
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
    const page = window.location.pathname.split("/").pop().toLowerCase();
    if (page === "about.html") initAbout();
    else if (page === "contact.html") initContact();
  });
})();
