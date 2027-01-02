/* ==========================================================================
   THE PEACE HOLIDAYS — VISA PORTAL & COUNTRY DETAIL LOGIC
   ========================================================================== */

(function () {
  "use strict";

  const CATEGORY_LABELS = {
    "e-visa": "E-Visa",
    "sticker-visa": "Sticker Visa",
    "visa-on-arrival": "Visa on Arrival",
    "visa-free": "Visa-Free Countries",
  };

  async function initVisaPortal() {
    await TPHUI.initChrome();
    const visas = await TPHStore.fetchStore("visas");
    const countries = visas?.countries || [];

    const disclaimerEl = document.getElementById("visa-portal-disclaimer");
    if (disclaimerEl && visas?.authorityDisclaimer) {
      disclaimerEl.textContent = visas.authorityDisclaimer;
    }

    let selectedCat = TPHStore.getParam("category") || "all";
    let selectedPurpose = "all";
    let query = TPHStore.getParam("q") || "";

    const searchInput = document.getElementById("visa-search-input");
    if (searchInput) searchInput.value = query;

    function syncActiveButtons() {
      document.querySelectorAll("#visa-category-filters .pill-btn").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.cat === selectedCat);
      });
      document.querySelectorAll("#visa-purpose-filters .pill-btn").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.purpose === selectedPurpose);
      });
    }

    function renderList() {
      const grid = document.getElementById("visa-directory-grid");
      const countBar = document.getElementById("visa-count-bar");
      if (!grid) return;

      const q = query.trim().toLowerCase();
      const filtered = countries.filter((c) => {
        if (selectedCat !== "all" && c.category !== selectedCat) return false;
        if (selectedPurpose !== "all" && !(c.visaTypes || []).includes(selectedPurpose)) return false;
        if (!q) return true;
        return (
          c.country.toLowerCase().includes(q) ||
          c.region.toLowerCase().includes(q) ||
          c.isoCode.toLowerCase().includes(q)
        );
      });

      if (countBar) {
        countBar.textContent = `Showing ${filtered.length} of ${countries.length} countries`;
      }

      if (!filtered.length) {
        grid.innerHTML = `
          <div class="card" style="grid-column:1/-1; padding:2.5rem; text-align:center;">
            <h3 class="font-display" style="margin:0; color:var(--tph-teal);">Need a Country Not Listed Above?</h3>
            <p style="margin:0.5rem auto 1.2rem; max-width:52ch; font-size:0.9rem; color:var(--tph-ink-muted);">
              Our Visa Desk handles tourist, business, and transit filings across 100+ jurisdictions. Submit an enquiry below for an up-to-date checklist and quotation.
            </p>
            <a href="#visa-general-apply" class="btn btn-teal">Request Custom Country Assistance</a>
          </div>
        `;
        return;
      }

      grid.innerHTML = filtered
        .map((c) => {
          const waMsg = `Hello The Peace Holidays Visa Desk! I want to enquire about ${c.country} (${CATEGORY_LABELS[c.category] || c.category}) visa fees, documents, and processing timeline.`;
          return `
            <article class="visa-card card-lift filter-item-enter">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.75rem;">
                  <div style="display:flex; align-items:center; gap:0.75rem;">
                    <span style="font-size:2.3rem; line-height:1;" aria-hidden="true">${c.flag}</span>
                    <div>
                      <h2 class="font-display" style="margin:0; font-size:1.25rem; color:var(--tph-teal);">${TPHStore.escapeHtml(c.country)}</h2>
                      <span style="font-size:0.75rem; color:var(--tph-ink-muted); display:inline-flex; align-items:center; gap:0.35rem;">
                        ${window.TPHMotifs ? window.TPHMotifs.locationPinSvg(14) : ""}
                        ${TPHStore.escapeHtml(c.region)} &middot; ${TPHStore.escapeHtml((c.visaTypes || []).join(", "))}
                      </span>
                    </div>
                  </div>
                  <span class="badge badge-gold">${TPHStore.escapeHtml(CATEGORY_LABELS[c.category] || c.category)}</span>
                </div>

                <p style="margin:0.85rem 0; font-size:0.84rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(c.summary)}</p>

                <div class="visa-fee-grid">
                  <div><span class="visa-fee-label">Embassy Fee</span><span class="visa-fee-val">${TPHStore.escapeHtml(c.embassyFee)}</span></div>
                  <div><span class="visa-fee-label">VFS Fee</span><span class="visa-fee-val">${TPHStore.escapeHtml(c.vfsFee)}</span></div>
                  <div><span class="visa-fee-label">Service Charges</span><span class="visa-fee-val">${TPHStore.escapeHtml(c.serviceCharge)}</span></div>
                  <div><span class="visa-fee-label">Selling Price</span><span class="visa-fee-val">${TPHStore.escapeHtml(c.sellingPrice)}</span></div>
                </div>
                <div style="margin-top:0.65rem; font-size:0.76rem; color:var(--tph-ink-muted);">
                  <strong>Processing:</strong> ${TPHStore.escapeHtml(c.processingTime)}
                </div>
              </div>

              <div style="display:flex; flex-wrap:wrap; gap:0.5rem; padding-top:0.5rem; border-top:1px solid var(--tph-border);">
                <button type="button" class="btn btn-primary btn-sm" data-quick-visa="${TPHStore.escapeHtml(c.slug)}" style="flex:1;">Apply Now</button>
                <a href="visa-country.html?country=${encodeURIComponent(c.slug)}" class="btn btn-teal btn-sm" style="flex:1;">Checklist</a>
                <a href="${TPHStore.buildWhatsAppUrl(waMsg)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">WhatsApp</a>
              </div>
            </article>
          `;
        })
        .join("");

      grid.querySelectorAll("[data-quick-visa]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = countries.find((x) => x.slug === btn.dataset.quickVisa);
          if (item) openQuickVisaModal(item);
        });
      });
    }

    function openQuickVisaModal(countryItem) {
      let backdrop = document.getElementById("tph-quick-visa-modal");
      if (!backdrop) {
        backdrop = document.createElement("div");
        backdrop.id = "tph-quick-visa-modal";
        backdrop.className = "modal-backdrop";
        backdrop.innerHTML = `
          <div class="modal-dialog" style="max-width:560px; padding:1.5rem;" role="dialog" aria-modal="true" aria-label="Quick Visa Application">
            <button type="button" class="circle-btn" data-close-qv aria-label="Close application form" style="position:absolute; top:0.85rem; right:0.85rem; z-index:4;">&times;</button>
            <div id="qv-form-mount"></div>
          </div>
        `;
        document.body.appendChild(backdrop);
        backdrop.addEventListener("click", (e) => {
          if (e.target === backdrop || e.target.closest("[data-close-qv]")) {
            backdrop.classList.remove("is-open");
          }
        });
      }
      const catLabel = CATEGORY_LABELS[countryItem.category] || countryItem.category;
      TPHUI.mountEnquiryForm("qv-form-mount", {
        source: "visa-enquiry",
        eyebrow: `${catLabel} Desk`,
        title: `Apply for ${countryItem.country} Visa`,
        subtitle: `Processing: ${countryItem.processingTime} · ${countryItem.sellingPrice}`,
        visaCountry: countryItem.country,
        defaultDestination: `${countryItem.country} (${catLabel})`,
        submitLabel: "Submit & Notify Visa Desk",
        whatsappPrompt: `Hello The Peace Holidays Visa Desk! I want to apply for ${countryItem.country} (${catLabel}) visa.`,
      });
      backdrop.classList.add("is-open");
    }

    syncActiveButtons();
    renderList();

    searchInput?.addEventListener("input", (e) => {
      query = e.target.value;
      renderList();
    });

    document.querySelectorAll("#visa-category-filters .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedCat = btn.dataset.cat;
        syncActiveButtons();
        renderList();
      });
    });

    document.querySelectorAll("#visa-purpose-filters .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedPurpose = btn.dataset.purpose;
        syncActiveButtons();
        renderList();
      });
    });

    TPHUI.mountEnquiryForm("visa-general-apply", {
      source: "visa-enquiry",
      eyebrow: "Visa Application & Desk",
      title: "Apply or Request Country Visa Quotation",
      subtitle: "Need verified fees or a custom country checklist? Submit your details and our Visa Desk will assist you.",
      submitLabel: "Submit Visa Enquiry",
    });

    TPHMotion.refresh(document);
  }

  async function initVisaDetail() {
    await TPHUI.initChrome();
    const visas = await TPHStore.fetchStore("visas");
    const slug = TPHStore.getParam("country");
    const country = (visas?.countries || []).find((c) => c.slug === slug) || (visas?.countries || [])[0];

    if (!country) return;
    document.title = `${country.country} Visa Checklist & Fees | The Peace Holidays`;

    const catLabel = CATEGORY_LABELS[country.category] || country.category;
    const heroEl = document.getElementById("vd-hero-content");
    if (heroEl) {
      heroEl.innerHTML = `
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:1rem;">
          <span style="font-size:3.25rem; line-height:1;" aria-hidden="true">${country.flag}</span>
          <div>
            <div style="display:flex; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.45rem;">
              <span class="badge badge-gold">${TPHStore.escapeHtml(catLabel)}</span>
              <span class="badge badge-dark">${TPHStore.escapeHtml(country.region)}</span>
              <span class="badge badge-dark">${TPHStore.escapeHtml(country.isoCode)}</span>
            </div>
            <h1 class="section-title" style="margin:0; color:var(--tph-teal);">${TPHStore.escapeHtml(country.country)} Visa Guide</h1>
          </div>
        </div>
        <p class="section-desc" style="margin-top:0.85rem;">${TPHStore.escapeHtml(country.summary)}</p>
        <div style="margin-top:1.35rem; display:flex; flex-wrap:wrap; gap:0.75rem;">
          <a href="#vd-apply-col" class="btn btn-primary">Apply Now ${TPHUI.ARROW_SVG}</a>
          <a href="${TPHStore.buildWhatsAppUrl(`Hello The Peace Holidays Visa Desk! I would like to apply for ${country.country} (${catLabel}). Please share verified fees and timelines.`)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline">Enquire on WhatsApp</a>
        </div>
      `;
    }

    const infoCol = document.getElementById("vd-info-col");
    if (infoCol) {
      infoCol.innerHTML = `
        <div class="card" style="padding:1.5rem;">
          <p class="eyebrow">Fee &amp; Timeline Summary</p>
          <h2 class="font-display" style="margin:0.35rem 0 1rem; font-size:1.45rem; color:var(--tph-teal);">Fees &amp; Processing Overview</h2>
          <div class="visa-fee-grid" style="gap:0.9rem; font-size:0.86rem;">
            <div><span class="visa-fee-label">Embassy Fee</span><span class="visa-fee-val">${TPHStore.escapeHtml(country.embassyFee)}</span></div>
            <div><span class="visa-fee-label">VFS Fee</span><span class="visa-fee-val">${TPHStore.escapeHtml(country.vfsFee)}</span></div>
            <div><span class="visa-fee-label">Service Charges</span><span class="visa-fee-val">${TPHStore.escapeHtml(country.serviceCharge)}</span></div>
            <div><span class="visa-fee-label">Selling Price</span><span class="visa-fee-val">${TPHStore.escapeHtml(country.sellingPrice)}</span></div>
            <div><span class="visa-fee-label">Processing Time</span><span class="visa-fee-val">${TPHStore.escapeHtml(country.processingTime)}</span></div>
            <div><span class="visa-fee-label">Stay &amp; Validity</span><span class="visa-fee-val">${TPHStore.escapeHtml(country.stayAndValidity)}</span></div>
          </div>
          <p style="margin:0.85rem 0 0; font-size:0.78rem; color:var(--tph-ink-muted);">
            <strong>Status:</strong> ${TPHStore.escapeHtml(country.lastVerified || "Verified on quotation")}
          </p>
        </div>

        <div class="card" style="padding:1.5rem;">
          <p class="eyebrow">Pre-Submission Checklist</p>
          <h2 class="font-display" style="margin:0.35rem 0 1rem; font-size:1.45rem; color:var(--tph-teal);">Required Documents</h2>
          <ul style="margin:0; padding-left:1.2rem; display:grid; gap:0.55rem; font-size:0.9rem;">
            ${(country.documents || []).map((doc) => `<li>${TPHStore.escapeHtml(doc)}</li>`).join("")}
          </ul>
        </div>

        <div class="notice-box">
          <span>&#9432;</span>
          <div>
            <strong style="display:block; margin-bottom:0.25rem;">Authority &amp; Immigration Disclaimer</strong>
            <p style="margin:0;">${TPHStore.escapeHtml(visas.authorityDisclaimer)}</p>
            ${
              (country.workflowNotes || []).length
                ? `<ul style="margin:0.65rem 0 0; padding-left:1.1rem; display:grid; gap:0.3rem;">${country.workflowNotes.map((n) => `<li>${TPHStore.escapeHtml(n)}</li>`).join("")}</ul>`
                : ""
            }
          </div>
        </div>
      `;
    }

    TPHUI.mountEnquiryForm("vd-apply-col", {
      source: "visa-enquiry",
      eyebrow: "Apply Now",
      title: `Apply for ${country.country} Visa`,
      subtitle: "Submit your travel window and contact details. Our Visa Desk will verify current fees, appointments, and document readiness.",
      visaCountry: country.country,
      defaultDestination: country.country,
      submitLabel: "Submit Visa Application Enquiry",
      whatsappPrompt: `Hello The Peace Holidays Visa Desk! I want to apply for a ${country.country} (${catLabel}) visa.`,
    });

    TPHMotion.refresh(document);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const page = (window.location.pathname.split("/").filter(Boolean).pop() || "").toLowerCase().replace(/\.html$/, "");
    if (page === "visa-country") {
      initVisaDetail();
    } else {
      initVisaPortal();
    }
  });
})();
