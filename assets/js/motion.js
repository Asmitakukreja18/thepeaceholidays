/* ==========================================================================
   THE PEACE HOLIDAYS — MOTION ENGINE (GSAP 3 + ScrollTrigger + Safe Fallback)
   Handles:
   1. Hero staggered text & CTA reveal
   2. Scroll-triggered section entrances (without CLS)
   3. Subtle parallax on hero / promo banners
   4. Horizontal drag-to-scroll galleries + navigation arrows
   5. Smooth animated number counters
   6. Sticky header scroll polish & smooth page transitions
   ========================================================================== */

(function () {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const prefersReducedMotion = () => reducedMotionQuery.matches;

  function initHeaderScroll() {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const onScroll = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function initHeroReveal() {
    const items = document.querySelectorAll(".hero-reveal-item");
    if (!items.length) return;

    if (prefersReducedMotion()) {
      document.body.classList.add("hero-ready");
      return;
    }

    if (window.gsap) {
      document.body.classList.add("hero-ready");
      window.gsap.fromTo(
        items,
        { y: 12, opacity: 0.01 },
        {
          y: 0,
          opacity: 1,
          duration: 0.58,
          stagger: 0.07,
          ease: "power2.out",
          clearProps: "transform",
        }
      );
    } else {
      requestAnimationFrame(() => document.body.classList.add("hero-ready"));
    }
  }

  function observeReveals(root) {
    const scope = root || document;
    const nodes = scope.querySelectorAll("[data-reveal]:not(.is-revealed), [data-clip-reveal]:not(.is-revealed)");
    if (!nodes.length) return;

    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      nodes.forEach((n) => n.classList.add("is-revealed"));
      return;
    }

    if (window.gsap && window.ScrollTrigger) {
      document.documentElement.classList.add("gsap-managed");
      nodes.forEach((el) => {
        const mode = el.getAttribute("data-reveal");
        const delay = parseFloat(el.getAttribute("data-delay") || "0");
        const fromVars = { opacity: 0, y: 18, x: 0, scale: 1 };
        if (mode === "fade-left") {
          fromVars.y = 0;
          fromVars.x = -16;
        } else if (mode === "fade-right") {
          fromVars.y = 0;
          fromVars.x = 16;
        } else if (mode === "scale") {
          fromVars.y = 10;
          fromVars.scale = 0.985;
        }
        window.gsap.fromTo(el, fromVars, {
          opacity: 1,
          x: 0,
          y: 0,
          scale: 1,
          duration: 0.64,
          delay,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
          onStart: () => el.classList.add("is-revealed"),
        });
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const delay = parseFloat(entry.target.getAttribute("data-delay") || "0");
            if (delay > 0) {
              entry.target.style.transitionDelay = `${delay}s`;
            }
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    nodes.forEach((n) => observer.observe(n));
  }

  function initCounters(root) {
    const scope = root || document;
    const counters = scope.querySelectorAll("[data-counter]:not(.is-counted)");
    if (!counters.length) return;

    const runCounter = (el) => {
      if (el.classList.contains("is-counted")) return;
      el.classList.add("is-counted");
      const target = parseFloat(el.getAttribute("data-counter") || "0");
      const suffix = el.getAttribute("data-suffix") || "";
      const prefix = el.getAttribute("data-prefix") || "";
      if (prefersReducedMotion() || !target) {
        el.textContent = `${prefix}${target.toLocaleString("en-IN")}${suffix}`;
        return;
      }

      const duration = 1250;
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(target * eased);
        el.textContent = `${prefix}${current.toLocaleString("en-IN")}${suffix}`;
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if (typeof IntersectionObserver === "undefined") {
      counters.forEach(runCounter);
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            runCounter(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.3 }
    );
    counters.forEach((c) => obs.observe(c));
  }

  function initParallax() {
    if (prefersReducedMotion()) return;
    const targets = document.querySelectorAll("[data-parallax]");
    if (!targets.length) return;

    if (window.gsap && window.ScrollTrigger) {
      targets.forEach((el) => {
        const shift = parseFloat(el.getAttribute("data-parallax") || "40");
        window.gsap.fromTo(
          el,
          { y: -shift * 0.4 },
          {
            y: shift * 0.4,
            ease: "none",
            scrollTrigger: {
              trigger: el.closest("section") || el,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      });
    }
  }

  function bindHorizontalTrack(trackEl, prevBtn, nextBtn, opts) {
    if (!trackEl || trackEl.dataset.dragBound === "1") return;
    trackEl.dataset.dragBound = "1";
    const options = opts || {};

    let isDown = false;
    let startX = 0;
    let scrollLeft = 0;
    let dragged = false;
    let isHovered = false;
    let pauseUntil = 0;
    let isInView = true;

    const pauseBriefly = (ms = 2200) => {
      pauseUntil = Math.max(pauseUntil, performance.now() + ms);
    };

    trackEl.addEventListener("mouseenter", () => {
      isHovered = true;
    });
    trackEl.addEventListener("mouseleave", () => {
      isHovered = false;
    });
    trackEl.addEventListener("focusin", () => pauseBriefly(3000));
    trackEl.addEventListener("touchstart", () => pauseBriefly(3500), { passive: true });
    trackEl.addEventListener("wheel", () => pauseBriefly(2200), { passive: true });

    trackEl.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") return;
      isDown = true;
      dragged = false;
      startX = e.pageX - trackEl.offsetLeft;
      scrollLeft = trackEl.scrollLeft;
      trackEl.classList.add("is-dragging");
      pauseBriefly(2800);
    });

    window.addEventListener("pointerup", () => {
      if (!isDown) return;
      isDown = false;
      trackEl.classList.remove("is-dragging");
      pauseBriefly(1600);
      setTimeout(() => {
        dragged = false;
      }, 60);
    });

    trackEl.addEventListener("pointermove", (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - trackEl.offsetLeft;
      const walk = (x - startX) * 1.25;
      if (Math.abs(walk) > 6) dragged = true;
      trackEl.scrollLeft = scrollLeft - walk;
    });

    trackEl.addEventListener(
      "click",
      (e) => {
        if (dragged) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true
    );

    const stepScroll = (dir) => {
      pauseBriefly(3200);
      const amount = Math.max(300, Math.round(trackEl.clientWidth * 0.78));
      if (options.loopHalf && dir < 0 && trackEl.scrollLeft < amount) {
        const half = trackEl.scrollWidth / 2;
        if (half > 100) trackEl.scrollLeft += half;
      }
      trackEl.scrollBy({ left: dir * amount, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    };

    if (prevBtn) prevBtn.addEventListener("click", () => stepScroll(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => stepScroll(1));

    // Smooth continuous auto-scroll when enabled and user allows motion
    if (options.autoScroll && !prefersReducedMotion()) {
      trackEl.classList.add("is-auto-scrolling");
      if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver(
          (entries) => {
            isInView = entries[0]?.isIntersecting ?? true;
          },
          { threshold: 0.08 }
        );
        io.observe(trackEl);
      }

      const speedPxPerSec = Number(options.speedPxPerSec || 46);
      let lastTs = performance.now();
      let subPx = 0;

      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
        lastTs = now;

        if (isInView && !isDown && !isHovered && now >= pauseUntil && !document.hidden) {
          const maxScroll = trackEl.scrollWidth - trackEl.clientWidth;
          if (maxScroll > 20) {
            subPx += speedPxPerSec * dt;
            if (subPx >= 1) {
              const step = Math.floor(subPx);
              subPx -= step;
              trackEl.scrollLeft += step;
            }
            if (options.loopHalf) {
              const half = trackEl.scrollWidth / 2;
              if (half > 100 && trackEl.scrollLeft >= half) {
                trackEl.scrollLeft -= half;
              }
            } else if (trackEl.scrollLeft >= maxScroll - 2) {
              trackEl.scrollLeft = 0;
            }
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  function initPageTransitions() {
    if (prefersReducedMotion()) return;
    let curtain = document.getElementById("tph-page-curtain");
    if (!curtain) {
      curtain = document.createElement("div");
      curtain.id = "tph-page-curtain";
      curtain.className = "page-curtain";
      curtain.setAttribute("aria-hidden", "true");
      document.body.appendChild(curtain);
    }

    window.addEventListener("pageshow", () => {
      curtain.classList.remove("is-active");
    });

    document.addEventListener("click", (e) => {
      const link = e.target.closest("a[href]");
      if (!link) return;
      if (link.target === "_blank" || link.hasAttribute("download")) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const href = link.getAttribute("href") || "";
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      try {
        const targetUrl = new URL(href, window.location.href);
        if (targetUrl.origin !== window.location.origin) return;
        if (targetUrl.pathname === window.location.pathname && targetUrl.search === window.location.search) {
          return;
        }
        e.preventDefault();
        const boardingLabel = link.getAttribute("data-boarding-label");
        if (boardingLabel) {
          let bt = document.getElementById("tph-boarding-transition");
          if (!bt) {
            bt = document.createElement("div");
            bt.id = "tph-boarding-transition";
            bt.className = "boarding-transition";
            bt.setAttribute("aria-hidden", "true");
            document.body.appendChild(bt);
          }
          bt.innerHTML = `<div class="boarding-transition-card"><div style="font-size:0.68rem; letter-spacing:0.2em; text-transform:uppercase; color:var(--tph-gold); font-weight:700;">BOARDING PASS &middot; DEPARTING</div><div class="font-display" style="font-size:1.35rem; margin-top:0.25rem;">${boardingLabel}</div></div>`;
          bt.classList.add("is-active");
          setTimeout(() => {
            window.location.href = targetUrl.href;
          }, 260);
          return;
        }
        curtain.classList.add("is-active");
        setTimeout(() => {
          window.location.href = targetUrl.href;
        }, 160);
      } catch {
        // Ignore malformed URLs
      }
    });
  }

  function initScrollProgress() {
    if (/\/admin(?:\.html)?$/i.test(window.location.pathname)) return;
    if (document.getElementById("tph-scroll-progress")) return;
    const bar = document.createElement("div");
    bar.id = "tph-scroll-progress";
    bar.className = "tph-scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    bar.innerHTML = `<div class="tph-scroll-progress-fill" id="tph-scroll-fill"><svg class="tph-scroll-progress-plane" width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg></div>`;
    document.body.appendChild(bar);

    const fill = document.getElementById("tph-scroll-fill");
    const update = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
      if (fill) fill.style.width = `${pct.toFixed(1)}%`;
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  function initDesktopCompassCursor() {
    if (prefersReducedMotion()) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (/\/admin(?:\.html)?$/i.test(window.location.pathname)) return;
    if (document.getElementById("tph-compass-cursor")) return;

    const cursor = document.createElement("div");
    cursor.id = "tph-compass-cursor";
    cursor.className = "tph-compass-cursor";
    cursor.setAttribute("aria-hidden", "true");
    cursor.innerHTML = `<svg class="tph-cursor-plane" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>`;
    document.body.appendChild(cursor);

    const planeEl = cursor.querySelector(".tph-cursor-plane");
    let mx = -100;
    let my = -100;
    let cx = -100;
    let cy = -100;
    let currentAngle = 45;
    let rafId = null;

    const renderCursor = () => {
      cx += (mx - cx) * 0.24;
      cy += (my - cy) * 0.24;
      const half = cursor.classList.contains("is-hovering") ? 23 : 18;
      cursor.style.transform = `translate3d(${cx - half}px, ${cy - half}px, 0)`;
      if (Math.abs(mx - cx) > 0.2 || Math.abs(my - cy) > 0.2) {
        rafId = requestAnimationFrame(renderCursor);
      } else {
        rafId = null;
      }
    };

    window.addEventListener(
      "mousemove",
      (e) => {
        const dx = e.clientX - mx;
        const dy = e.clientY - my;
        if (mx > -50 && Math.hypot(dx, dy) > 2.5 && planeEl) {
          const targetAngle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
          const delta = ((targetAngle - currentAngle + 540) % 360) - 180;
          currentAngle += delta;
          planeEl.style.transform = `rotate(${currentAngle.toFixed(1)}deg)`;
        }
        mx = e.clientX;
        my = e.clientY;
        cursor.classList.add("is-visible");
        const overInteractive = Boolean(e.target.closest("a, button, input, select, textarea"));
        cursor.classList.toggle("is-hovering", overInteractive);
        if (!rafId) rafId = requestAnimationFrame(renderCursor);
      },
      { passive: true }
    );
    document.addEventListener("mouseleave", () => cursor.classList.remove("is-visible"));
  }

  function initMagneticAndTilt(root) {
    if (prefersReducedMotion()) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const scope = root || document;

    scope.querySelectorAll(".btn-magnetic:not([data-mag-bound])").forEach((btn) => {
      btn.setAttribute("data-mag-bound", "1");
      btn.addEventListener("mousemove", (e) => {
        const r = btn.getBoundingClientRect();
        const dx = ((e.clientX - r.left) / r.width - 0.5) * 9;
        const dy = ((e.clientY - r.top) / r.height - 0.5) * 7;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener("mouseleave", () => {
        btn.style.transform = "";
      });
    });

    scope.querySelectorAll("[data-tilt]:not([data-tilt-bound])").forEach((card) => {
      card.setAttribute("data-tilt-bound", "1");
      card.addEventListener("mousemove", (e) => {
        const r = card.getBoundingClientRect();
        const rx = (((e.clientY - r.top) / r.height) - 0.5) * -5.5;
        const ry = (((e.clientX - r.left) / r.width) - 0.5) * 5.5;
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }

  function initAirplaneBackToTop() {
    if (document.getElementById("tph-back-top")) return;
    const btn = document.createElement("button");
    btn.id = "tph-back-top";
    btn.type = "button";
    btn.className = "back-to-top-plane";
    btn.setAttribute("aria-label", "Fly back to top");
    btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>`;
    document.body.appendChild(btn);

    window.addEventListener(
      "scroll",
      () => {
        btn.classList.toggle("is-visible", window.scrollY > 420);
      },
      { passive: true }
    );

    btn.addEventListener("click", () => {
      btn.classList.add("is-launching");
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      setTimeout(() => btn.classList.remove("is-launching"), 600);
    });
  }

  function initAll() {
    if (window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }
    initHeaderScroll();
    initHeroReveal();
    observeReveals(document);
    initCounters(document);
    initParallax();
    initPageTransitions();
    initScrollProgress();
    initDesktopCompassCursor();
    initMagneticAndTilt(document);
    initAirplaneBackToTop();
  }

  window.TPHMotion = {
    initAll,
    refresh: (root) => {
      observeReveals(root || document);
      initCounters(root || document);
      initMagneticAndTilt(root || document);
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    },
    bindHorizontalTrack,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
