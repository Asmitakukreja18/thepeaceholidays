/* ==========================================================================
   THE PEACE HOLIDAYS — VIDEO ENGINE & CINEMA MODAL PLAYER
   - Lazy loading via IntersectionObserver
   - Respects prefers-reduced-motion & Save-Data
   - Poster-first rendering; muted autoplay & looping for ambient slots
   - Hover-preview for vertical travel reels
   - Full-screen capable cinema modal for user-initiated videos
   ========================================================================== */

(function () {
  "use strict";

  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSaveData = () => Boolean(navigator.connection && navigator.connection.saveData);

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function createAmbientVideoHTML(opts) {
    const poster = escapeHtml(opts.posterUrl || "assets/images/hero/hero-serenity.jpg");
    const alt = escapeHtml(opts.alt || "The Peace Holidays Travel Experience");
    const mp4 = opts.mp4Url ? escapeHtml(opts.mp4Url) : "";
    const webm = opts.webmUrl ? escapeHtml(opts.webmUrl) : "";
    const priority = opts.priority ? "true" : "false";
    const hoverOnly = opts.hoverOnly ? "true" : "false";
    const showControl = Boolean(opts.showControl && (mp4 || webm));
    const parallaxAttr = opts.parallax ? `data-parallax="${opts.parallax}"` : "";

    return `
      <div class="ambient-video-box"
           data-mp4="${mp4}"
           data-webm="${webm}"
           data-priority="${priority}"
           data-hover-only="${hoverOnly}"
           ${parallaxAttr}>
        <img src="${poster}" alt="${alt}" ${opts.priority ? "" : 'loading="lazy"'} decoding="async" class="media-zoom" />
        ${
          showControl
            ? `<button type="button" class="video-toggle-btn" aria-label="Pause background video">Pause Video</button>`
            : ""
        }
      </div>
    `;
  }

  function mountAmbientVideos(root) {
    const boxes = (root || document).querySelectorAll(".ambient-video-box:not([data-mounted])");
    if (!boxes.length) return;

    boxes.forEach((box) => {
      box.setAttribute("data-mounted", "1");
      const mp4 = box.dataset.mp4;
      const webm = box.dataset.webm;
      if (!mp4 && !webm) return;
      if (isSaveData()) return;

      const priority = box.dataset.priority === "true";
      const hoverOnly = box.dataset.hoverOnly === "true";
      let userPaused = false;
      let videoEl = box.querySelector("video");

      const toggleBtn = box.querySelector(".video-toggle-btn");

      function attachVideo() {
        const img = box.querySelector("img");
        if (!videoEl) {
          videoEl = document.createElement("video");
          videoEl.muted = true;
          videoEl.defaultMuted = true;
          videoEl.loop = true;
          videoEl.autoplay = !hoverOnly;
          videoEl.playsInline = true;
          videoEl.setAttribute("muted", "");
          videoEl.setAttribute("playsinline", "");
          videoEl.preload = priority ? "auto" : "metadata";
          if (img) videoEl.poster = img.getAttribute("src") || "";

          if (webm) {
            const s = document.createElement("source");
            s.src = webm;
            s.type = "video/webm";
            videoEl.appendChild(s);
          }
          if (mp4) {
            const s = document.createElement("source");
            s.src = mp4;
            if (!/\.mov(\?|$)/i.test(mp4)) {
              s.type = "video/mp4";
            }
            videoEl.appendChild(s);
          }

          if (img) {
            img.insertAdjacentElement("afterend", videoEl);
          } else {
            box.appendChild(videoEl);
          }
        }

        if (!videoEl.dataset.tphBound) {
          videoEl.dataset.tphBound = "1";
          const markPlaying = () => box.classList.add("is-playing");
          videoEl.addEventListener("loadeddata", markPlaying);
          videoEl.addEventListener("canplay", markPlaying);
          videoEl.addEventListener("playing", markPlaying);
          videoEl.addEventListener("error", () => {
            box.classList.remove("is-playing");
          });
          if (videoEl.readyState >= 2) markPlaying();
        }
        return videoEl;
      }

      function playVideo() {
        if (userPaused) return;
        if (reducedMotion() && !priority) return;
        const v = attachVideo();
        const p = v.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {});
        }
      }

      function pauseVideo() {
        if (videoEl) videoEl.pause();
      }

      if (toggleBtn) {
        toggleBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          userPaused = !userPaused;
          if (userPaused) {
            pauseVideo();
            toggleBtn.textContent = "Play Video";
          } else {
            playVideo();
            toggleBtn.textContent = "Pause Video";
          }
        });
      }

      if (hoverOnly) {
        const trigger = box.closest("button, a, .reel-card, .dest-video-card") || box;
        trigger.addEventListener("mouseenter", playVideo);
        trigger.addEventListener("mouseleave", pauseVideo);
        trigger.addEventListener("focusin", playVideo);
        trigger.addEventListener("focusout", pauseVideo);
      } else if (priority) {
        playVideo();
      } else if ("IntersectionObserver" in window) {
        const obs = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                playVideo();
              } else {
                pauseVideo();
              }
            });
          },
          { rootMargin: "120px 0px", threshold: 0.15 }
        );
        obs.observe(box);
      } else {
        playVideo();
      }
    });
  }

  function ensureModal() {
    let modal = document.getElementById("tph-video-modal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "tph-video-modal";
    modal.className = "modal-backdrop";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-hidden", "true");
    modal.innerHTML = `
      <div class="modal-dialog" id="tph-video-dialog">
        <div class="video-stage" id="tph-video-stage"></div>
        <div style="padding:1.35rem 1.5rem; display:flex; flex-direction:column; gap:0.55rem;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:1rem;">
            <div>
              <p class="eyebrow" id="tph-modal-subtitle"></p>
              <h3 class="font-display" id="tph-modal-title" style="margin:0.25rem 0 0; font-size:1.4rem; color:var(--tph-teal);"></h3>
            </div>
            <button type="button" id="tph-modal-close" class="circle-btn" aria-label="Close video player">&times;</button>
          </div>
          <p id="tph-modal-desc" style="margin:0; font-size:0.92rem; color:var(--tph-ink-muted);"></p>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const closeModal = () => {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      document.getElementById("tph-video-stage").innerHTML = "";
    };

    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    modal.querySelector("#tph-modal-close").addEventListener("click", closeModal);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("is-open")) {
        closeModal();
      }
    });

    return modal;
  }

  function openVideoModal(item) {
    const modal = ensureModal();
    const dialog = modal.querySelector("#tph-video-dialog");
    const stage = modal.querySelector("#tph-video-stage");

    dialog.classList.toggle("modal-dialog--vertical", Boolean(item.vertical));
    modal.querySelector("#tph-modal-subtitle").textContent = item.subtitle || item.destination || "The Peace Holidays";
    modal.querySelector("#tph-modal-title").textContent = item.title || "Travel Story";
    modal.querySelector("#tph-modal-desc").textContent = item.description || "";

    if (item.embedUrl) {
      stage.innerHTML = `<iframe src="${escapeHtml(item.embedUrl)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${escapeHtml(item.title)}"></iframe>`;
    } else if (item.mp4Url || item.webmUrl) {
      const poster = item.posterUrl ? `poster="${escapeHtml(item.posterUrl)}"` : "";
      const webmSrc = item.webmUrl ? `<source src="${escapeHtml(item.webmUrl)}" type="video/webm">` : "";
      const mp4Type = item.mp4Url && !/\.mov(\?|$)/i.test(item.mp4Url) ? ' type="video/mp4"' : "";
      const mp4Src = item.mp4Url ? `<source src="${escapeHtml(item.mp4Url)}"${mp4Type}>` : "";
      stage.innerHTML = `<video controls autoplay playsinline ${poster}>${webmSrc}${mp4Src}</video>`;
    } else {
      stage.innerHTML = `
        <div style="position:relative; width:100%; height:100%;">
          <img src="${escapeHtml(item.posterUrl || "assets/images/hero/hero-serenity.jpg")}" alt="${escapeHtml(item.title)}" style="width:100%; height:100%; object-fit:cover; opacity:0.62;" />
          <div style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:1.5rem; color:var(--tph-ivory); background:rgba(7,32,54,0.55);">
            <span class="badge badge-gold">Video Slot Ready</span>
            <p style="margin:0.75rem 0 0; max-width:36ch; font-size:0.9rem;">Upload the real MP4 / WebM video or YouTube / Vimeo link for this item in <strong>admin.html</strong>.</p>
          </div>
        </div>
      `;
    }

    document.body.style.overflow = "hidden";
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }

  window.TPHVideo = {
    createAmbientVideoHTML,
    mountAmbientVideos,
    openVideoModal,
  };
})();
