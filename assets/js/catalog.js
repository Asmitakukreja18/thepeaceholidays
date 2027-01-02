/* ==========================================================================
   THE PEACE HOLIDAYS — DESTINATIONS, PACKAGES & SERVICES CONTROLLERS
   ========================================================================== */

(function () {
  "use strict";

  function packageCardHtml(p) {
    const code = (p.country || p.destinationLabel || "TPH").slice(0, 3).toUpperCase();
    return `
      <article class="card card-lift gold-border-trace boarding-card filter-item-enter" data-tilt>
        <div class="card-media" data-clip-reveal>
          <img src="${TPHStore.escapeHtml(p.image)}" alt="${TPHStore.escapeHtml(p.name)}" loading="lazy" class="media-zoom" />
          <div style="position:absolute; top:0.8rem; left:0.8rem; display:flex; gap:0.4rem;">
            <span class="badge badge-gold">${p.scope === "domestic" ? "India Domestic" : "International"}</span>
            <span class="badge badge-dark">${TPHStore.escapeHtml(p.duration)}</span>
          </div>
        </div>
        <div class="card-body">
          <div style="display:grid; gap:0.45rem;">
            <div class="boarding-route-strip">
              <span>IND &rarr; ${TPHStore.escapeHtml(code)}</span>
              <span>BOARDING PASS</span>
            </div>
            <p class="eyebrow">${TPHStore.escapeHtml(p.destinationLabel)}</p>
            <h3 class="font-display" style="margin:0; font-size:1.25rem; color:var(--tph-teal);">${TPHStore.escapeHtml(p.name)}</h3>
            <p style="margin:0; font-size:0.85rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(p.summary)}</p>
          </div>
          <div class="boarding-stub">
            <div>
              <div class="font-display" style="font-size:1.18rem; font-weight:700; color:var(--tph-teal);">${TPHStore.escapeHtml(p.priceRangeLabel)}</div>
              <div style="font-size:0.72rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(p.priceBasis)}</div>
            </div>
            <a href="package.html?slug=${encodeURIComponent(p.slug)}" class="btn btn-teal btn-sm" data-boarding-label="${TPHStore.escapeHtml(p.destinationLabel)}">View Itinerary &rarr;</a>
          </div>
        </div>
      </article>
    `;
  }

  async function initDestinationsList() {
    await TPHUI.initChrome();
    const destinations = await TPHStore.fetchStore("destinations");
    let scope = TPHStore.getParam("scope") || "all";
    let query = TPHStore.getParam("q") || "";

    const searchEl = document.getElementById("dest-search");
    if (searchEl) searchEl.value = query;

    function render() {
      const grid = document.getElementById("destinations-grid");
      const q = query.trim().toLowerCase();
      const filtered = (destinations || []).filter((d) => {
        if (scope !== "all" && d.scope !== scope) return false;
        if (!q) return true;
        return (
          d.name.toLowerCase().includes(q) ||
          d.country.toLowerCase().includes(q) ||
          (d.cities || []).some((c) => c.toLowerCase().includes(q))
        );
      });

      grid.innerHTML = filtered
        .map(
          (d) => `
          <a href="destination.html?slug=${encodeURIComponent(d.slug)}" class="card card-lift filter-item-enter">
            <div class="card-media">
              <img src="${TPHStore.escapeHtml(d.image)}" alt="${TPHStore.escapeHtml(d.name)}" loading="lazy" class="media-zoom" />
              <div style="position:absolute; top:0.8rem; left:0.8rem; display:flex; gap:0.4rem;">
                <span class="badge badge-gold">${d.scope === "domestic" ? "India Domestic" : TPHStore.escapeHtml(d.country)}</span>
                <span class="badge badge-dark">${TPHStore.escapeHtml(d.bestTimeToVisit)}</span>
              </div>
            </div>
            <div class="card-body">
              <div>
                <h2 class="font-display" style="margin:0 0 0.35rem; font-size:1.35rem; color:var(--tph-teal);">${TPHStore.escapeHtml(d.name)}</h2>
                <p style="margin:0; font-size:0.86rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(d.tagline)}</p>
              </div>
              <span style="font-size:0.82rem; font-weight:700; color:var(--tph-gold-deep);">Explore Guide, Gallery &amp; Packages &rarr;</span>
            </div>
          </a>
        `
        )
        .join("");
    }

    document.querySelectorAll("#dest-scope-filters .pill-btn").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.scope === scope);
      b.addEventListener("click", () => {
        scope = b.dataset.scope;
        document.querySelectorAll("#dest-scope-filters .pill-btn").forEach((x) => x.classList.toggle("is-active", x === b));
        render();
      });
    });

    searchEl?.addEventListener("input", (e) => {
      query = e.target.value;
      render();
    });

    render();
    TPHMotion.refresh(document);
  }

  async function initDestinationDetail() {
    await TPHUI.initChrome();
    const [destinations, packages, videos] = await Promise.all([
      TPHStore.fetchStore("destinations"),
      TPHStore.fetchStore("packages"),
      TPHStore.fetchStore("videos"),
    ]);

    const slug = TPHStore.getParam("slug");
    const dest = (destinations || []).find((d) => d.slug === slug) || (destinations || [])[0];
    if (!dest) return;

    document.title = `${dest.name} (${dest.country}) — Guide, Videos & Packages | The Peace Holidays`;

    const destVideos = (videos || []).filter((v) => v.destinationSlug === dest.slug);
    const heroVid = destVideos.find((v) => v.mp4Url || v.webmUrl);

    // Keep widescreen backdrop as crisp landscape image so portrait 9:16 videos never stretch/blur
    document.getElementById("dest-hero-media").innerHTML = TPHVideo.createAmbientVideoHTML({
      posterUrl: dest.image,
      alt: `${dest.name}, ${dest.country}`,
      priority: true,
      showControl: false,
      parallax: 26,
    });

    const copyEl = document.getElementById("dest-hero-copy");
    if (heroVid && (heroVid.mp4Url || heroVid.webmUrl)) {
      copyEl.classList.add("hero-content--split");
    }
    copyEl.innerHTML = `
      <div>
        <a href="destinations.html" style="color:var(--tph-gold); font-size:0.8rem; font-weight:700; text-transform:uppercase; letter-spacing:0.12em;">&larr; All Destinations</a>
        <div style="margin-top:0.85rem; display:flex; flex-wrap:wrap; gap:0.5rem;">
          <span class="badge badge-gold">${dest.scope === "domestic" ? "India Domestic" : TPHStore.escapeHtml(dest.country)}</span>
          <span class="badge badge-dark">Best Time: ${TPHStore.escapeHtml(dest.bestTimeToVisit)}</span>
        </div>
        <h1 class="hero-title" style="margin-top:0.75rem;">${TPHStore.escapeHtml(dest.name)}</h1>
        <p class="hero-subtitle">${TPHStore.escapeHtml(dest.tagline)}</p>
        <div style="margin-top:1rem; font-size:0.88rem; color:var(--tph-sand);">
          <strong>Key Cities &amp; Hubs:</strong> ${TPHStore.escapeHtml((dest.cities || []).join(" · "))}
        </div>
      </div>
      ${
        heroVid && (heroVid.mp4Url || heroVid.webmUrl)
          ? `
        <div class="dest-hero-reel">
          ${TPHVideo.createAmbientVideoHTML({
            mp4Url: heroVid.mp4Url,
            webmUrl: heroVid.webmUrl,
            posterUrl: heroVid.posterUrl || dest.image,
            alt: `${dest.name} video highlight`,
            priority: true,
            showControl: false,
          })}
          <div class="dest-hero-reel-caption">
            <span>${TPHStore.escapeHtml(dest.name)} Film</span>
            <button type="button" id="dest-hero-expand-btn" class="btn btn-primary btn-sm" style="padding:0.28rem 0.65rem; font-size:0.7rem;">Full Screen &#9654;</button>
          </div>
        </div>
      `
          : ""
      }
    `;

    const expandBtn = document.getElementById("dest-hero-expand-btn");
    if (expandBtn && heroVid) {
      expandBtn.addEventListener("click", () => {
        TPHVideo.openPlayer({
          title: `${dest.name} — Travel Film`,
          subtitle: dest.tagline,
          vertical: true,
          mp4Url: heroVid.mp4Url,
          webmUrl: heroVid.webmUrl,
          posterUrl: heroVid.posterUrl || dest.image,
        });
      });
    }

    const linkedPackages = (packages || []).filter(
      (p) => p.destinationSlug === dest.slug || (dest.packageSlugs || []).includes(p.slug)
    );
    const firstPkg = linkedPackages[0];

    document.getElementById("dest-main-col").innerHTML = `
      <div class="card" style="padding:1.5rem;">
        <p class="eyebrow">About Destination</p>
        <h2 class="font-display" style="margin:0.35rem 0 0.75rem; font-size:1.55rem; color:var(--tph-teal);">Why Visit ${TPHStore.escapeHtml(dest.name)}</h2>
        <p style="margin:0; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(dest.description)}</p>
        ${
          dest.visaSlug
            ? `<div style="margin-top:1.1rem;"><a href="visa-country.html?country=${encodeURIComponent(dest.visaSlug)}" class="btn btn-outline btn-sm">Check ${TPHStore.escapeHtml(dest.country)} Visa Checklist &rarr;</a></div>`
            : ""
        }
      </div>

      <div class="card" style="padding:1.5rem;">
        <p class="eyebrow">Sightseeing</p>
        <h2 class="font-display" style="margin:0.35rem 0 0.9rem; font-size:1.45rem; color:var(--tph-teal);">Popular Attractions</h2>
        <ul style="margin:0; padding-left:1.2rem; display:grid; gap:0.5rem; font-size:0.92rem;">
          ${(dest.attractions || []).map((a) => `<li>${TPHStore.escapeHtml(a)}</li>`).join("")}
        </ul>
      </div>

      <div class="card" style="padding:1.5rem;">
        <p class="eyebrow">Signature Moments</p>
        <h2 class="font-display" style="margin:0.35rem 0 0.9rem; font-size:1.45rem; color:var(--tph-teal);">Curated Experiences</h2>
        <ul style="margin:0; padding-left:1.2rem; display:grid; gap:0.5rem; font-size:0.92rem;">
          ${(dest.experiences || dest.highlights || []).map((x) => `<li>${TPHStore.escapeHtml(x)}</li>`).join("")}
        </ul>
      </div>

      ${
        firstPkg?.itinerary?.length
          ? `
        <div class="card" style="padding:1.5rem;">
          <p class="eyebrow">Sample Day Plan</p>
          <h2 class="font-display" style="margin:0.35rem 0 0.9rem; font-size:1.45rem; color:var(--tph-teal);">Itinerary Highlights</h2>
          <div style="display:grid; gap:0.75rem;">
            ${firstPkg.itinerary
              .map(
                (day) => `
              <div style="padding:0.8rem 1rem; border-radius:10px; background:var(--tph-ivory); border:1px solid var(--tph-border);">
                <strong style="color:var(--tph-teal);">Day ${day.day}: ${TPHStore.escapeHtml(day.title)}</strong>
                <p style="margin:0.25rem 0 0; font-size:0.85rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(day.description)}</p>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      `
          : ""
      }
    `;

    // Image & Video Gallery
    const galleryImgs = dest.gallery?.length ? dest.gallery : [dest.image];
    const galleryEl = document.getElementById("dest-gallery-section");
    galleryEl.innerHTML = `
      <div>
        <p class="eyebrow">Visual Gallery</p>
        <h2 class="section-title">${TPHStore.escapeHtml(dest.name)} Photo &amp; Video Gallery</h2>
        <div class="grid-3" style="margin-top:1.35rem;">
          ${galleryImgs
            .map(
              (img) => `
            <div class="card">
              <div class="card-media"><img src="${TPHStore.escapeHtml(img)}" alt="${TPHStore.escapeHtml(dest.name)}" loading="lazy" class="media-zoom" /></div>
            </div>
          `
            )
            .join("")}
          ${destVideos
            .map(
              (v) => `
            <button type="button" class="card card-lift" data-dvid="${TPHStore.escapeHtml(v.id)}" style="text-align:left; cursor:pointer; padding:0;">
              <div class="card-media">
                <img src="${TPHStore.escapeHtml(v.posterUrl || dest.image)}" alt="${TPHStore.escapeHtml(v.title)}" loading="lazy" class="media-zoom" />
                <div style="position:absolute; inset:0; background:rgba(7,32,54,0.45); display:flex; align-items:center; justify-content:center;">
                  <span class="play-badge">&#9654;</span>
                </div>
              </div>
              <div style="padding:0.9rem 1rem;">
                <strong style="color:var(--tph-teal); font-size:0.92rem;">${TPHStore.escapeHtml(v.title)}</strong>
              </div>
            </button>
          `
            )
            .join("")}
        </div>
      </div>
    `;
    galleryEl.querySelectorAll("[data-dvid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const v = destVideos.find((x) => x.id === btn.dataset.dvid);
        if (v) {
          TPHVideo.openVideoModal({
            title: v.title,
            subtitle: dest.name,
            description: v.description,
            mp4Url: v.mp4Url,
            webmUrl: v.webmUrl,
            embedUrl: v.embedUrl,
            posterUrl: v.posterUrl || dest.image,
          });
        }
      });
    });

    // Available Packages
    const pkgWrap = document.getElementById("dest-packages-section");
    if (linkedPackages.length) {
      pkgWrap.innerHTML = `
        <div>
          <p class="eyebrow">Ready to Customize</p>
          <h2 class="section-title">Available ${TPHStore.escapeHtml(dest.name)} Packages</h2>
          <div class="grid-3" style="margin-top:1.35rem;">
            ${linkedPackages.map(packageCardHtml).join("")}
          </div>
        </div>
      `;
    }

    TPHUI.mountEnquiryForm("dest-enquiry-mount", {
      source: "destination-enquiry",
      eyebrow: "Plan This Destination",
      title: `Enquire for ${dest.name}`,
      defaultDestination: dest.name,
      submitLabel: `Request ${dest.name} Quote`,
    });

    TPHVideo.mountAmbientVideos(document);
    TPHMotion.refresh(document);
  }

  async function initPackagesList() {
    await TPHUI.initChrome();
    const packages = await TPHStore.fetchStore("packages");
    let cat = TPHStore.getParam("cat") || "all";
    let query = TPHStore.getParam("q") || "";

    const searchEl = document.getElementById("pkg-search");
    if (searchEl) searchEl.value = query;

    function render() {
      const q = query.trim().toLowerCase();
      const filtered = (packages || []).filter((p) => {
        if (cat !== "all" && !(p.categories || []).includes(cat) && p.scope !== cat) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.destinationLabel.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q)
        );
      });
      document.getElementById("packages-grid").innerHTML = filtered.length
        ? filtered.map(packageCardHtml).join("")
        : `<div class="card" style="grid-column:1/-1; padding:2rem; text-align:center;">No matching packages found.</div>`;
    }

    document.querySelectorAll("#pkg-cat-filters .pill-btn").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.cat === cat);
      b.addEventListener("click", () => {
        cat = b.dataset.cat;
        document.querySelectorAll("#pkg-cat-filters .pill-btn").forEach((x) => x.classList.toggle("is-active", x === b));
        render();
      });
    });

    searchEl?.addEventListener("input", (e) => {
      query = e.target.value;
      render();
    });

    render();
    TPHMotion.refresh(document);
  }

  async function initPackageDetail() {
    await TPHUI.initChrome();
    const packages = await TPHStore.fetchStore("packages");
    const slug = TPHStore.getParam("slug");
    const pkg = (packages || []).find((p) => p.slug === slug) || (packages || [])[0];
    if (!pkg) return;

    document.title = `${pkg.name} | The Peace Holidays`;

    document.getElementById("pkg-hero-media").innerHTML = TPHVideo.createAmbientVideoHTML({
      posterUrl: pkg.image,
      alt: pkg.name,
      priority: true,
      parallax: 28,
    });

    document.getElementById("pkg-hero-copy").innerHTML = `
      <a href="packages.html" style="color:var(--tph-gold); font-size:0.8rem; font-weight:700; text-transform:uppercase; letter-spacing:0.12em;">&larr; All Packages</a>
      <div style="margin-top:0.85rem; display:flex; flex-wrap:wrap; gap:0.5rem;">
        <span class="badge badge-gold">${TPHStore.escapeHtml(pkg.duration)}</span>
        <span class="badge badge-dark">${TPHStore.escapeHtml(pkg.destinationLabel)}</span>
      </div>
      <h1 class="hero-title" style="margin-top:0.75rem;">${TPHStore.escapeHtml(pkg.name)}</h1>
      <p class="hero-subtitle">${TPHStore.escapeHtml(pkg.summary)}</p>
      <div style="margin-top:1.2rem; display:flex; flex-wrap:wrap; align-items:baseline; gap:0.75rem;">
        <span class="font-display" style="font-size:2rem; font-weight:700; color:var(--tph-gold);">${TPHStore.escapeHtml(pkg.priceRangeLabel)}</span>
        <span style="font-size:0.84rem; color:var(--tph-sand);">${TPHStore.escapeHtml(pkg.priceBasis)}</span>
      </div>
    `;

    document.getElementById("pkg-main-col").innerHTML = `
      <div class="notice-box">
        <span>&#9432;</span>
        <div>
          <strong>Pricing &amp; Hotel Note:</strong> ${TPHStore.escapeHtml(pkg.priceNote || "")}
          ${pkg.hotelInfo ? `<div style="margin-top:0.3rem;"><strong>Stay Tier:</strong> ${TPHStore.escapeHtml(pkg.hotelInfo)}</div>` : ""}
        </div>
      </div>

      <div class="card" style="padding:1.5rem;">
        <p class="eyebrow">Day-Wise Schedule</p>
        <h2 class="font-display" style="margin:0.35rem 0 1rem; font-size:1.5rem; color:var(--tph-teal);">Itinerary</h2>
        <div style="display:grid; gap:0.85rem;">
          ${(pkg.itinerary || [])
            .map(
              (d) => `
            <div style="padding:0.9rem 1.05rem; border-radius:10px; background:var(--tph-ivory); border:1px solid var(--tph-border);">
              <strong style="color:var(--tph-teal);">Day ${d.day} &mdash; ${TPHStore.escapeHtml(d.title)}</strong>
              <p style="margin:0.3rem 0 0; font-size:0.88rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(d.description)}</p>
            </div>
          `
            )
            .join("")}
        </div>
      </div>

      <div class="grid-2">
        <div class="card" style="padding:1.35rem;">
          <h3 class="font-display" style="margin:0 0 0.75rem; color:var(--tph-teal);">Inclusions</h3>
          <ul style="margin:0; padding-left:1.1rem; display:grid; gap:0.45rem; font-size:0.86rem;">
            ${(pkg.inclusions || []).map((i) => `<li>${TPHStore.escapeHtml(i)}</li>`).join("")}
          </ul>
        </div>
        <div class="card" style="padding:1.35rem;">
          <h3 class="font-display" style="margin:0 0 0.75rem; color:var(--tph-teal);">Exclusions</h3>
          <ul style="margin:0; padding-left:1.1rem; display:grid; gap:0.45rem; font-size:0.86rem;">
            ${(pkg.exclusions || []).map((e) => `<li>${TPHStore.escapeHtml(e)}</li>`).join("")}
          </ul>
        </div>
      </div>
    `;

    TPHUI.mountEnquiryForm("pkg-enquiry-mount", {
      source: "package-enquiry",
      eyebrow: "Book or Customize",
      title: `Enquire: ${pkg.destinationLabel}`,
      defaultDestination: pkg.destinationLabel,
      packageSlug: pkg.slug,
      submitLabel: "Request Package Quotation",
    });

    TPHMotion.refresh(document);
  }

  async function initServicesPage() {
    const chrome = await TPHUI.initChrome();
    const company = chrome ? chrome.company : await TPHStore.fetchStore("company");
    const grid = document.getElementById("services-list-grid");
    if (grid && company?.services) {
      grid.innerHTML = company.services
        .map(
          (s) => `
          <article id="${TPHStore.escapeHtml(s.slug)}" class="card card-lift" style="padding:1.5rem;" data-reveal>
            <span class="badge badge-gold" style="align-self:flex-start;">${TPHStore.escapeHtml(s.shortTitle)}</span>
            <h2 class="font-display" style="margin:0.75rem 0 0.4rem; font-size:1.45rem; color:var(--tph-teal);">${TPHStore.escapeHtml(s.name)}</h2>
            <p style="margin:0 0 0.9rem; font-size:0.9rem; color:var(--tph-ink-muted);">${TPHStore.escapeHtml(s.description)}</p>
            <ul style="margin:0; padding-left:1.15rem; display:grid; gap:0.35rem; font-size:0.85rem;">
              ${(s.highlights || []).map((h) => `<li>${TPHStore.escapeHtml(h)}</li>`).join("")}
            </ul>
          </article>
        `
        )
        .join("");
    }

    TPHUI.mountEnquiryForm("services-enquiry-mount", {
      source: "service-enquiry",
      eyebrow: "Service Desk",
      title: "Request Flights, Hotels, Cruises, Passports, or Forex",
      submitLabel: "Send Service Request",
    });

    TPHMotion.refresh(document);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const page = (window.location.pathname.split("/").filter(Boolean).pop() || "").toLowerCase().replace(/\.html$/, "");
    if (page === "destinations") initDestinationsList();
    else if (page === "destination") initDestinationDetail();
    else if (page === "packages") initPackagesList();
    else if (page === "package") initPackageDetail();
    else if (page === "services") initServicesPage();
  });
})();
