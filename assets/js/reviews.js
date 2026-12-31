/* ==========================================================================
   THE PEACE HOLIDAYS — CUSTOMER EXPERIENCES & REVIEW SUBMISSION
   ========================================================================== */

(function () {
  "use strict";

  async function initReviewsPage() {
    await TPHUI.initChrome();
    const [reviews, videos] = await Promise.all([
      TPHStore.fetchReviews(),
      TPHStore.fetchStore("videos"),
    ]);

    let activeDest = "all";
    const dests = ["all", ...Array.from(new Set((reviews || []).map((r) => r.destination).filter(Boolean)))];

    const filterWrap = document.getElementById("reviews-dest-filters");
    const grid = document.getElementById("reviews-page-grid");
    const summaryEl = document.getElementById("reviews-rating-summary");

    function renderFilters() {
      filterWrap.innerHTML = dests
        .map(
          (d) => `<button type="button" class="pill-btn ${d === activeDest ? "is-active" : ""}" data-rdest="${TPHStore.escapeHtml(d)}">${d === "all" ? "All Destinations" : TPHStore.escapeHtml(d)}</button>`
        )
        .join("");

      filterWrap.querySelectorAll("[data-rdest]").forEach((b) => {
        b.addEventListener("click", () => {
          activeDest = b.dataset.rdest;
          renderFilters();
          renderReviews();
        });
      });
    }

    function renderReviews() {
      const list = activeDest === "all" ? reviews : reviews.filter((r) => r.destination === activeDest);
      const avg = list.length
        ? (list.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / list.length).toFixed(1)
        : "5.0";
      if (summaryEl) {
        summaryEl.textContent = `${avg} ★ Average Rating · ${list.length} Published Stories`;
      }

      grid.innerHTML = list
        .map((r) => {
          const hasVid = r.sourceType !== "text" && (r.mp4Url || r.webmUrl || r.embedUrl);
          return `
            <article class="card card-lift filter-item-enter testimonial-card">
              <button type="button" class="card-media" data-revplay="${TPHStore.escapeHtml(r.id)}" style="border:0; padding:0; width:100%; cursor:pointer; text-align:left;">
                <img src="${TPHStore.escapeHtml(r.posterUrl || "assets/images/hero/hero-serenity.jpg")}" alt="${TPHStore.escapeHtml(r.customerName)}" loading="lazy" class="media-zoom" />
                <div style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(5,45,48,0.2), rgba(5,45,48,0.85)); display:flex; align-items:flex-end; justify-content:space-between; padding:1rem;">
                  <span class="badge badge-gold">${TPHStore.escapeHtml(r.destination)}</span>
                  ${hasVid ? `<span class="play-badge" style="width:38px; height:38px;">&#9654;</span>` : `<span class="badge badge-dark">Written Review</span>`}
                </div>
              </button>
              <div class="card-body">
                <div>
                  <div style="color:var(--tph-gold-deep); letter-spacing:2px;">${"★".repeat(r.rating || 5)}</div>
                  <h3 class="font-display" style="margin:0.35rem 0; font-size:1.2rem; color:var(--tph-teal);">${TPHStore.escapeHtml(r.headline)}</h3>
                  <p style="margin:0; font-size:0.88rem; color:var(--tph-ink-muted);">&ldquo;${TPHStore.escapeHtml(r.quote)}&rdquo;</p>
                </div>
                <div style="border-top:1px solid var(--tph-border); padding-top:0.75rem; font-size:0.78rem;">
                  <strong style="color:var(--tph-teal);">${TPHStore.escapeHtml(r.customerName)}</strong> &middot;
                  <span style="color:var(--tph-ink-muted);">${TPHStore.escapeHtml(r.verifiedSource)}</span>
                </div>
              </div>
            </article>
          `;
        })
        .join("");

      grid.querySelectorAll("[data-revplay]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = list.find((x) => x.id === btn.dataset.revplay);
          if (item) {
            TPHVideo.openVideoModal({
              title: item.headline,
              subtitle: `${item.customerName} · ${item.destination}`,
              description: item.quote,
              mp4Url: item.mp4Url,
              webmUrl: item.webmUrl,
              embedUrl: item.embedUrl,
              posterUrl: item.posterUrl,
            });
          }
        });
      });
    }

    // Reels gallery
    const reels = (videos || []).filter((v) => v.placement === "reel");
    const reelsGrid = document.getElementById("reviews-reels-grid");
    if (reelsGrid) {
      reelsGrid.innerHTML = reels
        .map(
          (r) => `
          <button type="button" class="reel-card card-lift" data-rvid="${TPHStore.escapeHtml(r.id)}">
            ${TPHVideo.createAmbientVideoHTML({ mp4Url: r.mp4Url, webmUrl: r.webmUrl, posterUrl: r.posterUrl, alt: r.title, hoverOnly: true })}
            <div class="reel-overlay">
              <span class="badge badge-gold" style="align-self:flex-start;">${TPHStore.escapeHtml(r.category)}</span>
              <div>
                <span class="play-badge" style="margin-bottom:0.5rem;">&#9654;</span>
                <div class="font-display" style="font-size:1rem; font-weight:600;">${TPHStore.escapeHtml(r.title)}</div>
              </div>
            </div>
          </button>
        `
        )
        .join("");
      TPHVideo.mountAmbientVideos(reelsGrid);
      reelsGrid.querySelectorAll("[data-rvid]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const r = reels.find((x) => x.id === btn.dataset.rvid);
          if (r) {
            TPHVideo.openVideoModal({
              title: r.title,
              subtitle: r.category,
              description: r.description,
              mp4Url: r.mp4Url,
              webmUrl: r.webmUrl,
              embedUrl: r.embedUrl,
              posterUrl: r.posterUrl,
              vertical: true,
            });
          }
        });
      });
    }

    // Open shared Review Submission Modal
    document.getElementById("open-review-submit")?.addEventListener("click", () => {
      TPHUI.openReviewModal();
    });

    renderFilters();
    renderReviews();
    TPHMotion.refresh(document);
  }

  document.addEventListener("DOMContentLoaded", initReviewsPage);
})();
