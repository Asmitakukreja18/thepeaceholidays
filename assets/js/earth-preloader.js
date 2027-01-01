/* ==========================================================================
   THE PEACE HOLIDAYS — OFFICIAL LOGO PRELOADER (ALL SCREENS)
   Matches the uploaded official emblem: Warm Ivory + Soft Sky + Royal Gold
   orbital rings + circling airplanes + official logo badge.
   ========================================================================== */

(function () {
  "use strict";

  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function runGlobalPreloader() {
    const preloader = document.getElementById("tph-preloader");
    if (!preloader) return;

    if (reducedMotion()) {
      preloader.remove();
      return;
    }

    preloader.setAttribute("aria-hidden", "true");
    preloader.innerHTML = `
      <div class="tph-logo-preloader-stage">
        <div class="tph-logo-orbit tph-logo-orbit--outer">
          <span class="tph-orbit-plane tph-orbit-plane--1">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>
          </span>
          <span class="tph-orbit-plane tph-orbit-plane--2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>
          </span>
        </div>
        <div class="tph-logo-orbit tph-logo-orbit--inner">
          <span class="tph-orbit-dot"></span>
        </div>
        <div class="tph-logo-emblem-wrap">
          <img src="assets/images/brand/peace-holidays-emblem.png" alt="The Peace Holidays Official Logo" decoding="sync" fetchpriority="high" />
        </div>
      </div>
      <div class="tph-preloader-brand is-visible">
        <div class="tph-preloader-brand-name">THE PEACE HOLIDAYS</div>
        <div class="tph-preloader-tagline">TRAVEL &bull; EXPLORE &bull; RELAX &middot; JOURNEY TO PEACE OF MIND</div>
        <div class="tph-preloader-gold-bar"></div>
      </div>
      <button type="button" id="tph-preloader-skip" class="tph-preloader-skip" aria-label="Enter website">
        Enter &rarr;
      </button>
    `;

    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      preloader.classList.add("is-done");
      setTimeout(() => preloader.remove(), 480);
    };

    document.getElementById("tph-preloader-skip")?.addEventListener("click", dismiss);

    const minShowMs = 950;
    const startMs = performance.now();

    const tryExit = () => {
      const waitMore = Math.max(0, minShowMs - (performance.now() - startMs));
      setTimeout(dismiss, waitMore);
    };

    if (document.readyState === "complete") {
      tryExit();
    } else {
      window.addEventListener("load", tryExit, { once: true });
      setTimeout(dismiss, 2200);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runGlobalPreloader);
  } else {
    runGlobalPreloader();
  }
})();
