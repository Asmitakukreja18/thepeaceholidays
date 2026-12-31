/* ==========================================================================
   THE PEACE HOLIDAYS — REUSABLE TRAVEL ANIMATION MOTIFS (SVG + CSS)
   Lightweight, brand-harmonized travel symbols:
   - Flying airplane along curved dotted flight route
   - Animated compass needle
   - Subtle rotating globe
   - Animated pulsing location pins
   - World route map with drawing flight arcs
   - Passport & suitcase micro-animations
   ========================================================================== */

(function () {
  "use strict";

  const AIRPLANE_PATH =
    "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z";

  function globeSvg(size) {
    const s = size || 22;
    return `
      <svg class="tph-motif-globe" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" />
        <ellipse class="tph-globe-meridian" cx="12" cy="12" rx="4.2" ry="9.5" />
        <path d="M2.8 9.2h18.4M2.8 14.8h18.4" opacity="0.75" />
      </svg>
    `;
  }

  function compassSvg(size) {
    const s = size || 26;
    return `
      <svg class="tph-motif-compass" width="${s}" height="${s}" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="13" stroke="currentColor" stroke-width="1.5" opacity="0.45" />
        <circle cx="16" cy="16" r="9.5" stroke="currentColor" stroke-width="1" stroke-dasharray="2 2.5" opacity="0.65" />
        <g class="tph-compass-needle">
          <polygon points="16,5.5 18.4,16 16,14.5 13.6,16" fill="#D6A12B" />
          <polygon points="16,26.5 18.4,16 16,17.5 13.6,16" fill="currentColor" opacity="0.5" />
        </g>
        <circle cx="16" cy="16" r="1.6" fill="#D6A12B" />
      </svg>
    `;
  }

  function locationPinSvg(size) {
    const s = size || 20;
    return `
      <span class="tph-pin-wrap" aria-hidden="true">
        <span class="tph-pin-ring"></span>
        <svg class="tph-pin-icon" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
          <path d="M12 21s-6.5-5.8-6.5-11A6.5 6.5 0 0 1 12 3.5a6.5 6.5 0 0 1 6.5 6.5c0 5.2-6.5 11-6.5 11Z" />
          <circle cx="12" cy="10" r="2.2" fill="#D6A12B" stroke="none" />
        </svg>
      </span>
    `;
  }

  function passportStampSvg(size) {
    const s = size || 40;
    return `
      <svg class="tph-passport-stamp" width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="9" y="6" width="30" height="36" rx="4" stroke="#D6A12B" stroke-width="1.8" />
        <rect x="13" y="10" width="22" height="28" rx="2" stroke="#D6A12B" stroke-width="1" stroke-dasharray="2.5 2.5" opacity="0.7" />
        <circle cx="24" cy="21" r="6" stroke="#D6A12B" stroke-width="1.4" />
        <ellipse cx="24" cy="21" rx="2.6" ry="6" stroke="#D6A12B" stroke-width="1.1" />
        <path d="M18 21h12M17 32h14" stroke="#D6A12B" stroke-width="1.5" stroke-linecap="round" />
      </svg>
    `;
  }

  function suitcaseSvg(size) {
    const s = size || 24;
    return `
      <svg class="tph-suitcase-icon" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <rect x="4" y="7" width="16" height="13" rx="2.5" />
        <path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2" />
        <path d="M9 7v13M15 7v13" opacity="0.65" />
        <circle class="tph-luggage-tag" cx="18.5" cy="10.5" r="1.5" fill="#D6A12B" stroke="none" />
      </svg>
    `;
  }

  function flightRouteDividerHTML(label) {
    return `
      <div class="tph-flight-divider" data-reveal aria-hidden="true">
        <div class="tph-flight-track">
          <svg viewBox="0 0 640 54" fill="none" preserveAspectRatio="none" class="tph-flight-svg">
            <path class="tph-route-base" d="M 10 38 Q 320 4 630 34" stroke="rgba(214,161,43,0.28)" stroke-width="1.6" stroke-dasharray="5 6" />
            <path class="tph-route-draw" d="M 10 38 Q 320 4 630 34" stroke="#D6A12B" stroke-width="1.8" stroke-dasharray="5 6" />
          </svg>
          <span class="tph-plane-runner">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#D6A12B">
              <path d="${AIRPLANE_PATH}" />
            </svg>
          </span>
        </div>
        ${label ? `<span class="tph-flight-label">${label}</span>` : ""}
      </div>
    `;
  }

  function worldRouteMapHTML() {
    return `
      <div class="tph-route-map-card" data-reveal>
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.75rem; margin-bottom:0.85rem;">
          <div>
            <span class="eyebrow" style="color:var(--tph-gold);">Global Network</span>
            <h3 class="font-display" style="margin:0.25rem 0 0; font-size:1.35rem; color:var(--tph-ivory);">Connecting India, Middle East, Europe &amp; Asia</h3>
          </div>
          <span style="font-size:0.78rem; color:var(--tph-sand);">Mumbai HQ &middot; Gurugram &middot; Kuşadası (Turkey)</span>
        </div>
        <div class="tph-map-stage">
          <svg viewBox="0 0 760 220" fill="none" class="tph-map-svg" aria-label="Travel route map from India to Europe, Dubai, and Southeast Asia">
            <!-- Subtle latitude/longitude grid -->
            <path d="M20 55H740M20 110H740M20 165H740" stroke="rgba(255,249,237,0.08)" stroke-width="1" />
            <path d="M160 15V205M380 15V205M600 15V205" stroke="rgba(255,249,237,0.08)" stroke-width="1" />

            <!-- Flight Route Arcs -->
            <path class="tph-map-arc" d="M 380 135 Q 250 38 118 68" stroke="#D6A12B" stroke-width="1.8" stroke-dasharray="5 5" />
            <path class="tph-map-arc tph-delay-1" d="M 380 135 Q 325 75 268 112" stroke="#D6A12B" stroke-width="1.8" stroke-dasharray="5 5" />
            <path class="tph-map-arc tph-delay-2" d="M 380 135 Q 290 48 195 72" stroke="#D6A12B" stroke-width="1.8" stroke-dasharray="5 5" />
            <path class="tph-map-arc tph-delay-3" d="M 380 135 Q 520 75 645 152" stroke="#D6A12B" stroke-width="1.8" stroke-dasharray="5 5" />
            <path class="tph-map-arc tph-delay-2" d="M 380 135 Q 480 65 565 112" stroke="#D6A12B" stroke-width="1.6" stroke-dasharray="4 5" />

            <!-- Hub Markers -->
            <g class="tph-map-hub">
              <circle cx="118" cy="68" r="10" fill="rgba(214,161,43,0.18)" />
              <circle cx="118" cy="68" r="4" fill="#D6A12B" />
              <text x="118" y="92" text-anchor="middle" fill="#FFF9ED" font-size="11" font-weight="600">Europe / UK</text>
            </g>
            <g class="tph-map-hub">
              <circle cx="195" cy="72" r="11" fill="rgba(214,161,43,0.2)" />
              <circle cx="195" cy="72" r="4.5" fill="#D6A12B" />
              <text x="195" y="54" text-anchor="middle" fill="#D6A12B" font-size="11" font-weight="700">Turkey Office</text>
            </g>
            <g class="tph-map-hub">
              <circle cx="268" cy="112" r="9" fill="rgba(214,161,43,0.18)" />
              <circle cx="268" cy="112" r="4" fill="#D6A12B" />
              <text x="268" y="135" text-anchor="middle" fill="#FFF9ED" font-size="11" font-weight="600">Dubai / UAE</text>
            </g>
            <g class="tph-map-hub">
              <circle cx="380" cy="135" r="14" fill="rgba(214,161,43,0.25)" />
              <circle cx="380" cy="135" r="5.5" fill="#D6A12B" />
              <text x="380" y="164" text-anchor="middle" fill="#D6A12B" font-size="12" font-weight="700">Mumbai &amp; Gurugram</text>
            </g>
            <g class="tph-map-hub">
              <circle cx="565" cy="112" r="9" fill="rgba(214,161,43,0.18)" />
              <circle cx="565" cy="112" r="4" fill="#D6A12B" />
              <text x="565" y="96" text-anchor="middle" fill="#FFF9ED" font-size="11" font-weight="600">Singapore &amp; Vietnam</text>
            </g>
            <g class="tph-map-hub">
              <circle cx="645" cy="152" r="10" fill="rgba(214,161,43,0.18)" />
              <circle cx="645" cy="152" r="4.5" fill="#D6A12B" />
              <text x="645" y="176" text-anchor="middle" fill="#FFF9ED" font-size="11" font-weight="600">Bali &amp; Australia</text>
            </g>
          </svg>
        </div>
      </div>
    `;
  }

  function globeOrbitHTML(size) {
    const s = size || 26;
    return `
      <span class="globe-orbit-wrap" aria-hidden="true">
        <span class="globe-orbit-ring"><span class="globe-orbit-dot"></span></span>
        ${globeSvg(s)}
      </span>
    `;
  }

  function cloudTransitionHTML() {
    return `
      <div class="cloud-transition" aria-hidden="true">
        <svg viewBox="0 0 1440 72" preserveAspectRatio="none">
          <path class="cloud-drift-layer" fill="rgba(255,249,237,0.42)" d="M0,48 C180,16 340,68 540,36 C740,6 920,58 1120,28 C1280,6 1380,34 1440,42 L1440,72 L0,72 Z" />
          <path fill="var(--tph-ivory)" d="M0,56 C240,24 440,70 720,44 C980,20 1200,64 1440,38 L1440,72 L0,72 Z" />
        </svg>
      </div>
    `;
  }

  function mountMotifs() {
    document.querySelectorAll("[data-motif='globe']").forEach((el) => {
      el.innerHTML = globeSvg(Number(el.dataset.size) || 20);
    });
    document.querySelectorAll("[data-motif='globe-orbit']").forEach((el) => {
      el.innerHTML = globeOrbitHTML(Number(el.dataset.size) || 28);
    });
    document.querySelectorAll("[data-motif='cloud-wipe']").forEach((el) => {
      el.innerHTML = cloudTransitionHTML();
    });
    document.querySelectorAll("[data-motif='compass']").forEach((el) => {
      el.innerHTML = compassSvg(Number(el.dataset.size) || 26);
    });
    document.querySelectorAll("[data-motif='pin']").forEach((el) => {
      el.innerHTML = locationPinSvg(Number(el.dataset.size) || 18);
    });
    document.querySelectorAll("[data-motif='passport']").forEach((el) => {
      el.innerHTML = passportStampSvg(Number(el.dataset.size) || 40);
    });
    document.querySelectorAll("[data-motif='suitcase']").forEach((el) => {
      el.innerHTML = suitcaseSvg(Number(el.dataset.size) || 24);
    });
    document.querySelectorAll("[data-motif='flight-divider']").forEach((el) => {
      el.innerHTML = flightRouteDividerHTML(el.dataset.label || "");
    });
    document.querySelectorAll("[data-motif='route-map']").forEach((el) => {
      el.innerHTML = worldRouteMapHTML();
    });
  }

  window.TPHMotifs = {
    globeSvg,
    globeOrbitHTML,
    cloudTransitionHTML,
    compassSvg,
    locationPinSvg,
    passportStampSvg,
    suitcaseSvg,
    flightRouteDividerHTML,
    worldRouteMapHTML,
    mountMotifs,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountMotifs);
  } else {
    mountMotifs();
  }
})();
