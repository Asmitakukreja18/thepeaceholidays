/* ==========================================================================
   THE PEACE HOLIDAYS — HOMEPAGE HYDRATION & INTERACTIONS
   ========================================================================== */

(function () {
  "use strict";

  async function initHome() {
    const chrome = await TPHUI.initChrome();
    const company = chrome ? chrome.company : await TPHStore.fetchStore("company");
    const destinations = chrome ? chrome.destinations : await TPHStore.fetchStore("destinations");

    const [packages, visas, videos, banners, reviews] = await Promise.all([
      TPHStore.fetchStore("packages"),
      TPHStore.fetchStore("visas"),
      TPHStore.fetchStore("videos"),
      TPHStore.fetchStore("banners"),
      TPHStore.fetchReviews(),
    ]);

    // 1. Hero Video
    const heroVideo = (videos || []).find((v) => v.placement === "hero");
    const heroMediaSlot = document.getElementById("hero-media-slot");
    if (heroMediaSlot) {
      const targetMp4 = heroVideo?.mp4Url || "assets/videos/hero-peace-holidays.mp4";
      const targetWebm = heroVideo?.webmUrl || "";
      const existingBox = heroMediaSlot.querySelector(".ambient-video-box");
      if (!existingBox || existingBox.dataset.mp4 !== targetMp4 || existingBox.dataset.webm !== targetWebm) {
        heroMediaSlot.innerHTML = TPHVideo.createAmbientVideoHTML({
          mp4Url: targetMp4,
          webmUrl: targetWebm,
          posterUrl: heroVideo?.posterUrl || "assets/images/hero/hero-serenity.jpg",
          alt: heroVideo?.title || "The Peace Holidays scenic horizon",
          priority: true,
          showControl: Boolean(targetMp4 || targetWebm),
          parallax: 36,
        });
      }
      TPHVideo.mountAmbientVideos(heroMediaSlot);
      if (heroVideo?.description) {
        const sub = document.getElementById("hero-subtitle-text");
        if (sub) sub.textContent = heroVideo.description;
      }
    }

    // 2B. Limited-Time Early Bird Offer Countdown Strip
    const offerSlot = document.getElementById("home-offer-strip");
    if (offerSlot) {
      const offer = company?.earlyBirdOffer || {
        badge: "Limited-Time Offer",
        headline: "Early Bird Holiday Offer — Save up to ₹9,000",
        subcopy: "Lock in special seasonal fares on signature international & honeymoon packages before the offer timer resets.",
        ctaLabel: "Claim Offer Now",
        ctaHref: "#book-your-trip",
        cycleHours: 72,
      };
      const cycleMs = Math.max(1, Number(offer.cycleHours || 72)) * 3600 * 1000;
      const calcRemaining = () => Math.max(1000, cycleMs - (Date.now() % cycleMs));
      offerSlot.innerHTML = `
        <div class="offer-banner-card">
          <div>
            <span class="badge badge-gold">&#9200; ${TPHStore.escapeHtml(offer.badge || "Limited-Time Offer")}</span>
            <h2 class="font-display" style="margin:0.55rem 0 0.25rem; font-size:clamp(1.25rem, 2.5vw, 1.65rem); color:#fffcf4;">
              ${TPHStore.escapeHtml(offer.headline)}
            </h2>
            <p style="margin:0; font-size:0.86rem; color:rgba(255,252,244,0.84); max-width:56ch;">
              ${TPHStore.escapeHtml(offer.subcopy)}
            </p>
          </div>
          <div class="offer-timer-grid" aria-label="Offer countdown timer">
            <div class="offer-timer-cell"><span class="offer-timer-val" id="tph-cd-days">00</span><span class="offer-timer-lbl">Days</span></div>
            <div class="offer-timer-cell"><span class="offer-timer-val" id="tph-cd-hrs">00</span><span class="offer-timer-lbl">Hrs</span></div>
            <div class="offer-timer-cell"><span class="offer-timer-val" id="tph-cd-min">00</span><span class="offer-timer-lbl">Min</span></div>
            <div class="offer-timer-cell"><span class="offer-timer-val" id="tph-cd-sec">00</span><span class="offer-timer-lbl">Sec</span></div>
          </div>
          <div>
            <a href="${TPHStore.escapeHtml(offer.ctaHref || "#book-your-trip")}" class="btn btn-primary">
              <span>${TPHStore.escapeHtml(offer.ctaLabel || "Claim Offer Now")}</span> ${TPHUI.ARROW_SVG}
            </a>
          </div>
        </div>
      `;
      const dEl = document.getElementById("tph-cd-days");
      const hEl = document.getElementById("tph-cd-hrs");
      const mEl = document.getElementById("tph-cd-min");
      const sEl = document.getElementById("tph-cd-sec");
      const paintCountdown = () => {
        const totalSec = Math.floor(calcRemaining() / 1000);
        const pad = (n) => String(n).padStart(2, "0");
        if (dEl) dEl.textContent = pad(Math.floor(totalSec / 86400));
        if (hEl) hEl.textContent = pad(Math.floor((totalSec % 86400) / 3600));
        if (mEl) mEl.textContent = pad(Math.floor((totalSec % 3600) / 60));
        if (sEl) sEl.textContent = pad(totalSec % 60);
      };
      paintCountdown();
      setInterval(paintCountdown, 1000);
    }

    // 2. Discovery Search Bar
    const discForm = document.getElementById("home-discovery-form");
    if (discForm) {
      discForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const q = (document.getElementById("disc-query").value || "").trim();
        const mode = document.getElementById("disc-mode").value;
        const scope = document.getElementById("disc-scope").value;
        const params = new URLSearchParams();
        if (q) params.set("q", q);
        if (scope !== "all" && mode !== "visa") params.set("scope", scope);
        const page = mode === "visa" ? "visa.html" : mode === "packages" ? "packages.html" : "destinations.html";
        window.location.href = `${page}${params.toString() ? "?" + params.toString() : ""}`;
      });
    }

    // 3. Horizontally Scrolling Video Destination Cards
    const destCarousel = document.getElementById("home-dest-carousel");
    const destVideoMap = new Map();
    (videos || [])
      .filter((v) => v.placement === "destination" && v.destinationSlug)
      .forEach((v) => {
        if (!destVideoMap.has(v.destinationSlug)) destVideoMap.set(v.destinationSlug, v);
      });

    if (destCarousel) {
      const list = destinations || [];
      const counterEl = document.getElementById("home-dest-counter");
      const totalStr = String(list.length).padStart(2, "0");
      if (counterEl) counterEl.textContent = `01 / ${totalStr}`;

      const renderCard = (d, idx) => {
        const vid = destVideoMap.get(d.slug);
        const numStr = String(idx + 1).padStart(2, "0");
        return `
          <a href="destination.html?slug=${encodeURIComponent(d.slug)}" class="dest-video-card card-lift gold-border-trace" data-tilt data-clip-reveal data-boarding-label="${TPHStore.escapeHtml(d.name)}">
            ${TPHVideo.createAmbientVideoHTML({
              mp4Url: vid?.mp4Url,
              webmUrl: vid?.webmUrl,
              posterUrl: vid?.posterUrl || d.image,
              alt: `${d.name}, ${d.country}`,
            })}
            <div class="dest-video-overlay">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
                <div style="display:grid; gap:0.4rem;">
                  <span class="badge badge-gold tph-pin-drop">${window.TPHMotifs ? window.TPHMotifs.locationPinSvg(13) : ""} ${d.scope === "domestic" ? "India Domestic" : TPHStore.escapeHtml(d.country)}</span>
                  <span class="tph-stamp-seal">${numStr} &middot; PASSPORT READY</span>
                </div>
                <span class="badge badge-dark">${TPHStore.escapeHtml(d.bestTimeToVisit)}</span>
              </div>
              <div>
                <h3 class="font-display" style="margin:0; font-size:1.55rem; color:var(--tph-ivory);">${TPHStore.escapeHtml(d.name)}</h3>
                <p style="margin:0.35rem 0 0.75rem; font-size:0.84rem; color:rgba(238,231,216,0.9);">${TPHStore.escapeHtml(d.tagline)}</p>
                <span class="dest-video-cta">Explore Destination &rarr;</span>
              </div>
            </div>
          </a>
        `;
      };

      // Render twice for a seamless infinite loop during auto-scroll
      destCarousel.innerHTML = [...list.map(renderCard), ...list.map(renderCard)].join("");

      destCarousel.addEventListener(
        "scroll",
        () => {
          if (!counterEl || !list.length) return;
          const halfWidth = destCarousel.scrollWidth / 2;
          const cardWidth = Math.max(260, halfWidth / list.length);
          const wrappedScroll = halfWidth > 0 ? destCarousel.scrollLeft % halfWidth : destCarousel.scrollLeft;
          const idx = ((Math.round(wrappedScroll / cardWidth)) % list.length) + 1;
          counterEl.textContent = `${String(idx).padStart(2, "0")} / ${totalStr}`;
        },
        { passive: true }
      );

      TPHMotion.bindHorizontalTrack(
        destCarousel,
        document.getElementById("dest-prev-btn"),
        document.getElementById("dest-next-btn"),
        { autoScroll: true, loopHalf: true, speedPxPerSec: 46 }
      );
    }

    // 3B. Airplane Window Destination Showcase
    const winGrid = document.getElementById("home-window-showcase");
    if (winGrid) {
      const winList = (destinations || []).filter((d) => ["bali", "dubai", "turkey", "manali"].includes(d.slug)).slice(0, 4);
      winGrid.innerHTML = winList
        .map(
          (d) => `
          <a href="destination.html?slug=${encodeURIComponent(d.slug)}" class="plane-window-card" data-reveal data-boarding-label="${TPHStore.escapeHtml(d.name)}">
            <div class="plane-window-frame gold-border-trace">
              <div class="plane-window-inner" data-clip-reveal>
                <img src="${TPHStore.escapeHtml(d.image)}" alt="${TPHStore.escapeHtml(d.name)}" loading="lazy" />
                <div class="plane-window-cloud"></div>
              </div>
            </div>
            <div>
              <span class="eyebrow">${TPHStore.escapeHtml(d.country)}</span>
              <h3 class="font-display" style="margin:0.25rem 0 0.2rem; font-size:1.3rem; color:var(--tph-teal);">${TPHStore.escapeHtml(d.name)}</h3>
              <span style="font-size:0.82rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(d.bestTimeToVisit)}</span>
            </div>
          </a>
        `
        )
        .join("");
    }

    // 4. Vertical Travel Reels
    const reelsGrid = document.getElementById("home-reels-grid");
    const allReels = (videos || []).filter((v) => v.placement === "reel");
    const destNameMap = new Map((destinations || []).map((d) => [d.slug, d.name]));

    function renderReels(cat) {
      if (!reelsGrid) return;
      const list = cat === "all" ? allReels : allReels.filter((r) => r.category === cat);
      if (!list.length) {
        reelsGrid.innerHTML = `<div class="card" style="grid-column:1/-1; padding:2rem; text-align:center;">No reels in this category yet. Upload or publish reels via <strong>admin.html</strong>.</div>`;
        return;
      }
      reelsGrid.innerHTML = list
        .map((r) => {
          const dName = r.destinationSlug ? destNameMap.get(r.destinationSlug) : "";
          return `
            <button type="button" class="reel-card card-lift filter-item-enter" data-reel-id="${TPHStore.escapeHtml(r.id)}">
              ${TPHVideo.createAmbientVideoHTML({
                mp4Url: r.mp4Url,
                webmUrl: r.webmUrl,
                posterUrl: r.posterUrl,
                alt: r.title,
                hoverOnly: true,
              })}
              <div class="reel-overlay">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem;">
                  <span class="badge badge-dark">${TPHStore.escapeHtml(r.category)}</span>
                  ${r.durationLabel ? `<span class="badge badge-gold">${TPHStore.escapeHtml(r.durationLabel)}</span>` : ""}
                </div>
                <div style="display:flex; flex-direction:column; gap:0.55rem;">
                  <span class="play-badge" aria-hidden="true">&#9654;</span>
                  <div>
                    ${dName ? `<div style="font-size:0.72rem; color:var(--tph-gold); font-weight:700;">${TPHStore.escapeHtml(dName)}</div>` : ""}
                    <div class="font-display" style="font-size:1rem; font-weight:600; line-height:1.25;">${TPHStore.escapeHtml(r.title)}</div>
                  </div>
                </div>
              </div>
            </button>
          `;
        })
        .join("");

      TPHVideo.mountAmbientVideos(reelsGrid);
      reelsGrid.querySelectorAll("[data-reel-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = allReels.find((x) => x.id === btn.dataset.reelId);
          if (item) {
            TPHVideo.openVideoModal({
              title: item.title,
              subtitle: item.category,
              description: item.description,
              destination: item.destinationSlug ? destNameMap.get(item.destinationSlug) : "",
              mp4Url: item.mp4Url,
              webmUrl: item.webmUrl,
              embedUrl: item.embedUrl,
              posterUrl: item.posterUrl,
              vertical: true,
            });
          }
        });
      });
    }

    renderReels("all");
    document.querySelectorAll("#home-reel-filters .pill-btn").forEach((pill) => {
      pill.addEventListener("click", () => {
        document.querySelectorAll("#home-reel-filters .pill-btn").forEach((p) => p.classList.remove("is-active"));
        pill.classList.add("is-active");
        renderReels(pill.dataset.cat);
      });
    });

    // 5. Featured Holiday Packages (Boarding-Pass Inspired Cards)
    const pkgGrid = document.getElementById("home-packages-grid");
    if (pkgGrid) {
      const featured = (packages || []).filter((p) => p.isFeatured).slice(0, 6);
      pkgGrid.innerHTML = featured
        .map((p) => {
          const code = (p.country || p.destinationLabel || "TPH").slice(0, 3).toUpperCase();
          return `
          <article class="card card-lift gold-border-trace boarding-card" data-tilt data-reveal>
            <div class="card-media" data-clip-reveal>
              <img src="${TPHStore.escapeHtml(p.image)}" alt="${TPHStore.escapeHtml(p.name)}" loading="lazy" class="media-zoom" />
              <div style="position:absolute; top:0.85rem; left:0.85rem; display:flex; gap:0.4rem;">
                <span class="badge badge-gold">${p.scope === "domestic" ? "India Domestic" : "International"}</span>
                <span class="badge badge-dark">${TPHStore.escapeHtml(p.duration)}</span>
              </div>
            </div>
            <div class="card-body">
              <div style="display:grid; gap:0.55rem;">
                <div class="boarding-route-strip">
                  <span>IND &rarr; ${TPHStore.escapeHtml(code)}</span>
                  <span>BOARDING PASS</span>
                </div>
                <p class="eyebrow">${TPHStore.escapeHtml(p.destinationLabel)}</p>
                <h3 class="font-display" style="margin:0; font-size:1.25rem; color:var(--tph-teal);">${TPHStore.escapeHtml(p.name)}</h3>
                <p style="margin:0; font-size:0.86rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(p.summary)}</p>
              </div>
              <div class="boarding-stub">
                <div>
                  <div class="font-display" style="font-size:1.2rem; font-weight:700; color:var(--tph-teal);">${TPHStore.escapeHtml(p.priceRangeLabel)}</div>
                  <div style="font-size:0.72rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(p.priceBasis)}</div>
                </div>
                <a href="package.html?slug=${encodeURIComponent(p.slug)}" class="btn btn-teal btn-sm" data-boarding-label="${TPHStore.escapeHtml(p.destinationLabel)}">View Itinerary &rarr;</a>
              </div>
            </div>
          </article>
        `;
        })
        .join("");
    }

    // 6. Full-Width Promotional Video Banners
    const promoWrap = document.getElementById("home-promo-banners");
    if (promoWrap) {
      promoWrap.innerHTML = (banners || [])
        .map(
          (b) => `
          <div class="promo-banner" data-reveal>
            <div class="hero-media">
              ${TPHVideo.createAmbientVideoHTML({
                mp4Url: b.mp4Url,
                webmUrl: b.webmUrl,
                posterUrl: b.posterUrl,
                alt: b.title,
                showControl: Boolean(b.mp4Url || b.webmUrl),
                parallax: 30,
              })}
            </div>
            <div class="hero-scrim"></div>
            <div class="promo-banner-content">
              <p class="eyebrow" style="color:var(--tph-gold);">${TPHStore.escapeHtml(b.eyebrow || "Spotlight")}</p>
              <h2 class="font-display" style="margin:0.45rem 0 0; font-size:clamp(1.7rem,3vw,2.5rem); line-height:1.15;">${TPHStore.escapeHtml(b.title)}</h2>
              <p style="margin:0.85rem 0 1.4rem; color:var(--tph-sand); font-size:0.96rem;">${TPHStore.escapeHtml(b.description)}</p>
              <div style="display:flex; flex-wrap:wrap; gap:0.75rem;">
                ${b.ctaLabel ? `<a href="${TPHStore.escapeHtml(b.ctaHref || "packages.html")}" class="btn btn-primary">${TPHStore.escapeHtml(b.ctaLabel)} ${TPHUI.ARROW_SVG}</a>` : ""}
                ${b.secondaryLabel ? `<a href="${TPHStore.escapeHtml(b.secondaryHref || "contact.html")}" class="btn btn-glass">${TPHStore.escapeHtml(b.secondaryLabel)}</a>` : ""}
              </div>
            </div>
          </div>
        `
        )
        .join("");
    }

    // 7. Visa Services Showcase (4 Categories + Featured Countries)
    const visaCatsEl = document.getElementById("home-visa-categories");
    if (visaCatsEl && visas?.categories) {
      visaCatsEl.innerHTML = visas.categories
        .map(
          (cat) => `
          <a href="visa.html?category=${encodeURIComponent(cat.id)}" class="card card-lift" style="padding:1.35rem;" data-reveal>
            <span class="badge badge-gold" style="align-self:flex-start;">${TPHStore.escapeHtml(cat.label)}</span>
            <h3 class="font-display" style="margin:0.8rem 0 0.4rem; font-size:1.25rem; color:var(--tph-teal);">${TPHStore.escapeHtml(cat.label)}</h3>
            <p style="margin:0; font-size:0.85rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(cat.description)}</p>
          </a>
        `
        )
        .join("");
    }

    const visaCountriesEl = document.getElementById("home-visa-countries");
    if (visaCountriesEl && visas?.countries) {
      visaCountriesEl.innerHTML = visas.countries
        .slice(0, 6)
        .map(
          (v) => `
          <a href="visa-country.html?country=${encodeURIComponent(v.slug)}" class="visa-card card-lift" data-reveal>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem;">
              <div style="display:flex; align-items:center; gap:0.85rem;">
                <span style="font-size:2rem;" aria-hidden="true">${v.flag}</span>
                <div>
                  <strong style="color:var(--tph-teal); font-size:1rem; display:block;">${TPHStore.escapeHtml(v.country)}</strong>
                  <span style="font-size:0.76rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(v.region)} &middot; ${TPHStore.escapeHtml(v.visaTypes.join(", "))}</span>
                </div>
              </div>
              <span style="color:var(--tph-gold-deep); font-weight:700;">&rarr;</span>
            </div>
          </a>
        `
        )
        .join("");
    }
    if (visas?.authorityDisclaimer) {
      const discEl = document.getElementById("home-visa-disclaimer");
      if (discEl) discEl.textContent = visas.authorityDisclaimer;
    }

    // 8. Complete Travel Services (Clean White Editorial Cards, Zero Heavy Green)
    const servicesEl = document.getElementById("home-services-grid");
    if (servicesEl && company?.services) {
      servicesEl.innerHTML = company.services
        .map(
          (s) => `
          <a href="services.html#${encodeURIComponent(s.slug)}" class="card card-lift gold-border-trace" style="padding:1.35rem;" data-reveal>
            <span class="badge badge-gold" style="align-self:flex-start;">${TPHStore.escapeHtml(s.shortTitle)}</span>
            <h3 class="font-display" style="margin:0.85rem 0 0.4rem; font-size:1.2rem; color:var(--tph-teal);">${TPHStore.escapeHtml(s.name)}</h3>
            <p style="margin:0; font-size:0.84rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(s.tagline)}</p>
          </a>
        `
        )
        .join("");
    }

    // 9. Customer Video Testimonials & Reviews
    document.getElementById("home-open-review-btn")?.addEventListener("click", () => {
      TPHUI.openReviewModal();
    });
    const reviewsEl = document.getElementById("home-reviews-grid");
    if (reviewsEl) {
      reviewsEl.innerHTML = (reviews || [])
        .slice(0, 6)
        .map((r) => {
          const hasVid = r.sourceType !== "text" && (r.mp4Url || r.webmUrl || r.embedUrl);
          const stars = "★".repeat(r.rating || 5);
          return `
            <article class="card card-lift testimonial-card" data-reveal>
              <button type="button" class="card-media" data-review-id="${TPHStore.escapeHtml(r.id)}" style="border:0; padding:0; width:100%; cursor:pointer; text-align:left;">
                <img src="${TPHStore.escapeHtml(r.posterUrl || "assets/images/hero/hero-serenity.jpg")}" alt="${TPHStore.escapeHtml(r.customerName)}" loading="lazy" class="media-zoom" />
                <div style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(7,32,54,0.2), rgba(7,32,54,0.82)); display:flex; align-items:flex-end; justify-content:space-between; padding:1rem;">
                  <span class="badge badge-gold">${TPHStore.escapeHtml(r.destination)}</span>
                  ${hasVid ? `<span class="play-badge" style="width:38px; height:38px;">&#9654;</span>` : `<span class="badge badge-dark">Verified Review</span>`}
                </div>
              </button>
              <div class="card-body">
                <div>
                  <div style="color:var(--tph-gold-deep); font-size:0.95rem; letter-spacing:2px;" aria-label="${r.rating} out of 5 stars">${stars}</div>
                  <h3 class="font-display" style="margin:0.35rem 0; font-size:1.15rem; color:var(--tph-teal);">${TPHStore.escapeHtml(r.headline)}</h3>
                  <p style="margin:0; font-size:0.86rem; color:var(--tph-ink-muted);">&ldquo;${TPHStore.escapeHtml(r.quote)}&rdquo;</p>
                </div>
                <div style="border-top:1px solid var(--tph-border); padding-top:0.7rem; font-size:0.78rem;">
                  <strong style="color:var(--tph-teal);">${TPHStore.escapeHtml(r.customerName)}</strong> &middot;
                  <span style="color:var(--tph-ink-muted);">${TPHStore.escapeHtml(r.verifiedSource)}</span>
                </div>
              </div>
            </article>
          `;
        })
        .join("");

      reviewsEl.querySelectorAll("[data-review-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = (reviews || []).find((x) => x.id === btn.dataset.reviewId);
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

    // 10. Founders & Why Choose Us
    const foundersEl = document.getElementById("home-founders-grid");
    if (foundersEl && company?.founders) {
      foundersEl.innerHTML = company.founders
        .map(
          (f) => `
          <div class="card card-lift founder-card">
            <div class="founder-layout">
              <div class="founder-portrait-frame">
                ${
                  f.photo
                    ? `<img src="${TPHStore.escapeHtml(f.photo)}" alt="${TPHStore.escapeHtml(f.name)}" loading="lazy" class="founder-portrait-img" />`
                    : `<div class="founder-fallback-badge">${TPHStore.escapeHtml(f.initials)}</div>`
                }
              </div>
              <div style="flex:1; min-width:0;">
                <strong style="color:var(--tph-teal); font-size:1.05rem; display:block;">${TPHStore.escapeHtml(f.name)}</strong>
                <span style="font-size:0.74rem; color:var(--tph-gold-deep); font-weight:700; display:block; margin-top:0.15rem;">${TPHStore.escapeHtml(f.role)}</span>
                <p style="margin:0.6rem 0 0; font-size:0.82rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(f.bio)}</p>
              </div>
            </div>
          </div>
        `
        )
        .join("");
    }

    const whyEl = document.getElementById("home-why-grid");
    if (whyEl && company?.whyChooseUs) {
      whyEl.innerHTML = company.whyChooseUs
        .map(
          (w) => `
          <div style="padding:0.85rem; border-radius:10px; background:var(--tph-ivory); border:1px solid var(--tph-border);">
            <strong style="font-size:0.86rem; color:var(--tph-teal); display:block;">${TPHStore.escapeHtml(w.title)}</strong>
            <span style="font-size:0.78rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(w.description)}</span>
          </div>
        `
        )
        .join("");
    }

    // 11. Offices & Enquiry Form
    const officesEl = document.getElementById("home-offices-list");
    if (officesEl && company?.offices) {
      officesEl.innerHTML = company.offices
        .map(
          (o) => `
          <div class="card card-lift" style="padding:1rem 1.2rem;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
              <div style="display:flex; align-items:center; gap:0.5rem;">
                ${window.TPHMotifs ? window.TPHMotifs.locationPinSvg(18) : ""}
                <strong style="color:var(--tph-teal);">${TPHStore.escapeHtml(o.label)}</strong>
              </div>
              <span class="badge badge-teal">${TPHStore.escapeHtml(o.country)}</span>
            </div>
            <p style="margin:0.4rem 0; font-size:0.82rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(o.address)}</p>
            <a href="${TPHStore.escapeHtml(o.phoneHref)}" style="font-size:0.84rem; font-weight:700; color:var(--tph-gold-deep);">${TPHStore.escapeHtml(o.phone)}</a>
          </div>
        `
        )
        .join("");
    }

    TPHUI.mountEnquiryForm("home-enquiry-mount", {
      source: "custom-trip-planner",
      title: "Custom Trip & Visa Enquiry",
      subtitle: "Tell us your destination, dates, and preferences—zero hidden fees.",
      submitLabel: "Request Custom Quote",
    });

    TPHVideo.mountAmbientVideos(document);
    TPHMotion.refresh(document);
  }

  document.addEventListener("DOMContentLoaded", initHome);
})();
