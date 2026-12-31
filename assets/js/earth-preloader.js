/* ==========================================================================
   THE PEACE HOLIDAYS — GLOBAL 3D EARTH & ORBITING AIRPLANES PRELOADER
   - Black & antique metallic-gold aesthetic (matching uploaded visual ref)
   - Three.js 3D Earth + 3 sculpted 3D gold airplanes on tilted elliptical rings
   - True front/back 3D depth occlusion + glowing gold trails
   - Automatic 2D 3D-projected Canvas fallback if WebGL/CDN unavailable
   - Respects prefers-reduced-motion & sessionStorage (no repeat delay)
   ========================================================================== */

(function () {
  "use strict";

  const SESSION_KEY = "tph_earth_preloader_seen";
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ensurePreloaderMarkup() {
    let el = document.getElementById("tph-preloader");
    if (!el) {
      el = document.createElement("div");
      el.id = "tph-preloader";
      el.className = "tph-preloader";
      document.body.prepend(el);
    }
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = `
      <div id="tph-earth-stage" class="tph-earth-stage"></div>
      <div class="tph-preloader-brand" id="tph-preloader-brand">
        <div class="tph-preloader-brand-name">THE PEACE HOLIDAYS</div>
        <div class="tph-preloader-tagline">YOUR JOURNEY. OUR PASSION.</div>
      </div>
      <button type="button" id="tph-preloader-skip" class="tph-preloader-skip" aria-label="Enter website">
        Enter Site &rarr;
      </button>
    `;
    return el;
  }

  function buildProceduralEarthCanvases() {
    const w = 1024;
    const h = 512;

    const colorCanvas = document.createElement("canvas");
    colorCanvas.width = w;
    colorCanvas.height = h;
    const ctx = colorCanvas.getContext("2d");

    const bumpCanvas = document.createElement("canvas");
    bumpCanvas.width = w;
    bumpCanvas.height = h;
    const bctx = bumpCanvas.getContext("2d");

    // Glossy deep-black oceans
    ctx.fillStyle = "#060709";
    ctx.fillRect(0, 0, w, h);
    bctx.fillStyle = "#101010";
    bctx.fillRect(0, 0, w, h);

    // Simplified geographical landmass polygons (lon/lat -> equirectangular x/y)
    const continents = [
      // North America
      [[-168,65],[-140,70],[-95,72],[-62,53],[-75,38],[-82,25],[-96,19],[-106,22],[-118,32],[-125,49],[-148,60]],
      // South America
      [[-80,10],[-64,11],[-48,2],[-35,-6],[-39,-18],[-53,-33],[-66,-45],[-70,-54],[-75,-46],[-72,-20],[-81,-5]],
      // Greenland
      [[-52,60],[-20,70],[-26,81],[-58,78]],
      // Europe
      [[-9,37],[3,43],[12,44],[26,41],[32,46],[38,56],[28,69],[12,68],[4,59],[-5,50]],
      // Africa
      [[-17,15],[-6,35],[11,37],[32,31],[43,12],[51,11],[40,-10],[33,-26],[20,-35],[13,-20],[9,4],[-8,5]],
      // Asia + India + Middle East
      [[32,42],[44,41],[58,24],[66,25],[73,19],[78,8],[84,18],[92,22],[102,13],[105,3],[110,20],[122,31],[130,42],[142,54],[165,64],[138,72],[90,74],[52,68],[38,56]],
      // Indonesia / Maritime SE Asia
      [[96,5],[105,-6],[116,-8],[127,-4],[120,2],[104,1]],
      // Australia
      [[114,-22],[129,-14],[142,-11],[153,-26],[147,-38],[132,-32],[116,-34]],
    ];

    const toXY = (lon, lat) => [((lon + 180) / 360) * w, ((90 - lat) / 180) * h];

    const goldGrad = ctx.createLinearGradient(0, 0, w, h);
    goldGrad.addColorStop(0, "#b8841b");
    goldGrad.addColorStop(0.35, "#ebd07a");
    goldGrad.addColorStop(0.65, "#c99628");
    goldGrad.addColorStop(1, "#f2d885");

    ctx.fillStyle = goldGrad;
    ctx.strokeStyle = "#f7df94";
    ctx.lineWidth = 2.2;
    bctx.fillStyle = "#d4d4d4";

    continents.forEach((poly) => {
      ctx.beginPath();
      bctx.beginPath();
      poly.forEach(([lon, lat], idx) => {
        const [x, y] = toXY(lon, lat);
        if (idx === 0) {
          ctx.moveTo(x, y);
          bctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
          bctx.lineTo(x, y);
        }
      });
      ctx.closePath();
      bctx.closePath();
      ctx.fill();
      ctx.stroke();
      bctx.fill();
    });

    // Subtle golden city-light sparkles across travel hubs
    const hubs = [
      [72.8, 19.0], [77.2, 28.6], [55.3, 25.2], [28.9, 41.0], [-0.1, 51.5],
      [2.3, 48.8], [103.8, 1.3], [115.2, -8.4], [100.5, 13.7], [139.7, 35.7],
      [-74.0, 40.7], [151.2, -33.8], [31.2, 30.0], [51.5, 25.3],
    ];
    hubs.forEach(([lon, lat]) => {
      const [x, y] = toXY(lon, lat);
      const rg = ctx.createRadialGradient(x, y, 0, x, y, 9);
      rg.addColorStop(0, "rgba(255, 236, 168, 0.95)");
      rg.addColorStop(0.5, "rgba(214, 161, 43, 0.45)");
      rg.addColorStop(1, "rgba(214, 161, 43, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
    });

    return { colorCanvas, bumpCanvas };
  }

  function createThreePlane(THREE, mat) {
    const group = new THREE.Group();

    // Fuselage
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.19, 10), mat);
    body.rotation.x = Math.PI / 2;
    group.add(body);

    // Swept main wings
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.04);
    wingShape.lineTo(0.13, -0.045);
    wingShape.lineTo(0.13, -0.068);
    wingShape.lineTo(0, -0.02);
    wingShape.lineTo(-0.13, -0.068);
    wingShape.lineTo(-0.13, -0.045);
    wingShape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.008, bevelEnabled: false });
    const wings = new THREE.Mesh(wingGeo, mat);
    wings.rotation.x = Math.PI / 2;
    wings.position.y = 0.003;
    group.add(wings);

    // Vertical tail stabilizer
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.045, 0.036), mat);
    tail.position.set(0, 0.02, -0.075);
    group.add(tail);

    // Horizontal rear stabilizer
    const hTail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.005, 0.025), mat);
    hTail.position.set(0, 0.004, -0.08);
    group.add(hTail);

    return group;
  }

  function startThreeScene(stageEl, onCompleteTimeline) {
    const THREE = window.THREE;
    if (!THREE) return false;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return false;
    }

    const width = stageEl.clientWidth || window.innerWidth;
    const height = stageEl.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    stageEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    const isMobile = width < 640;
    const baseZ = isMobile ? 5.2 : 4.25;
    camera.position.set(0, 0.18, baseZ);

    // Lighting: warm golden metallic highlights + deep charcoal contrast
    scene.add(new THREE.AmbientLight(0x2a2316, 1.35));
    const keyLight = new THREE.DirectionalLight(0xffe19c, 2.8);
    keyLight.position.set(4, 3, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd6a12b, 1.45);
    rimLight.position.set(-4, -2, -3);
    scene.add(rimLight);

    // Earth
    const { colorCanvas, bumpCanvas } = buildProceduralEarthCanvases();
    const colorTex = new THREE.CanvasTexture(colorCanvas);
    const bumpTex = new THREE.CanvasTexture(bumpCanvas);

    const earthMat = new THREE.MeshStandardMaterial({
      map: colorTex,
      bumpMap: bumpTex,
      bumpScale: 0.035,
      roughnessMap: bumpTex,
      roughness: 0.34,
      metalness: 0.72,
    });
    const earth = new THREE.Mesh(new THREE.SphereGeometry(1.32, 64, 48), earthMat);
    earth.rotation.y = -1.1; // Face India/Europe/Middle East first
    scene.add(earth);

    // Subtle golden rim atmosphere halo
    const rimMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.375, 48, 32),
      new THREE.MeshBasicMaterial({
        color: 0xd6a12b,
        transparent: true,
        opacity: 0.07,
        side: THREE.BackSide,
      })
    );
    scene.add(rimMesh);

    // Minimal faint background stars
    const starPositions = new Float32Array(240 * 3);
    for (let i = 0; i < 240; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 24;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      starPositions[i * 3 + 2] = -4 - Math.random() * 10;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    scene.add(
      new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xf4dc96, size: 0.035, transparent: true, opacity: 0.55 })
      )
    );

    // Three elliptical 3D orbital rings + 3 metallic-gold airplanes + glowing trails
    const planeMat = new THREE.MeshStandardMaterial({
      color: 0xf0cf73,
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0x3b2806,
      emissiveIntensity: 0.45,
    });

    const orbitsConfig = [
      { rx: 1.72, rz: 1.56, tiltX: 0.42, tiltZ: -0.35, speed: 0.92, angle: 0.2 },
      { rx: 1.88, rz: 1.66, tiltX: -0.58, tiltZ: 0.44, speed: -0.78, angle: 2.4 },
      { rx: 1.64, rz: 1.82, tiltX: 0.22, tiltZ: 0.72, speed: 1.06, angle: 4.3 },
    ];

    const orbitSystem = orbitsConfig.map((cfg) => {
      const container = new THREE.Group();
      container.rotation.x = cfg.tiltX;
      container.rotation.z = cfg.tiltZ;
      scene.add(container);

      // Ring ellipse points
      const pts = [];
      const segs = 120;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * cfg.rx, 0, Math.sin(a) * cfg.rz));
      }
      const ringGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const ringMat = new THREE.LineBasicMaterial({ color: 0xd6a12b, transparent: true, opacity: 0.36 });
      container.add(new THREE.Line(ringGeo, ringMat));

      // Glowing flight trail behind plane
      const trailLen = 28;
      const trailPts = Array.from({ length: trailLen }, () => new THREE.Vector3());
      const trailGeo = new THREE.BufferGeometry().setFromPoints(trailPts);
      const trailMat = new THREE.LineBasicMaterial({ color: 0xffe49e, transparent: true, opacity: 0.85 });
      const trailLine = new THREE.Line(trailGeo, trailMat);
      container.add(trailLine);

      const plane = createThreePlane(THREE, planeMat);
      container.add(plane);

      return { cfg, plane, trailGeo, trailLen, angle: cfg.angle };
    });

    let rafId = 0;
    let alive = true;
    const startTime = performance.now();
    let revealedBrand = false;

    const onResize = () => {
      if (!alive) return;
      const nw = stageEl.clientWidth || window.innerWidth;
      const nh = stageEl.clientHeight || window.innerHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", onResize);

    const animate = (now) => {
      if (!alive) return;
      const elapsed = (now - startTime) / 1000;
      const dt = 0.016;

      earth.rotation.y += 0.0038;

      // Subtle camera zoom out during brand reveal phase
      if (elapsed > 1.05) {
        const t = Math.min(1, (elapsed - 1.05) / 0.9);
        const eased = 1 - Math.pow(1 - t, 3);
        camera.position.z = baseZ + eased * 0.65;
        if (!revealedBrand) {
          revealedBrand = true;
          onCompleteTimeline();
        }
      }

      orbitSystem.forEach((orb) => {
        orb.angle += orb.cfg.speed * dt;
        const x = Math.cos(orb.angle) * orb.cfg.rx;
        const z = Math.sin(orb.angle) * orb.cfg.rz;
        orb.plane.position.set(x, 0, z);

        const nextA = orb.angle + (orb.cfg.speed >= 0 ? 0.05 : -0.05);
        const nx = Math.cos(nextA) * orb.cfg.rx;
        const nz = Math.sin(nextA) * orb.cfg.rz;
        orb.plane.lookAt(orb.plane.parent.localToWorld(new THREE.Vector3(nx, 0, nz)));

        // Update trail positions behind airplane
        const posAttr = orb.trailGeo.getAttribute("position");
        for (let i = 0; i < orb.trailLen; i++) {
          const ta = orb.angle - (orb.cfg.speed >= 0 ? 1 : -1) * (i * 0.032);
          posAttr.setXYZ(i, Math.cos(ta) * orb.cfg.rx, 0, Math.sin(ta) * orb.cfg.rz);
        }
        posAttr.needsUpdate = true;
      });

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
    };
  }

  // Lightweight 2D Canvas 3D-Projected Fallback (depth-sorted front/back planes)
  function startCanvasFallback(stageEl, onCompleteTimeline) {
    const canvas = document.createElement("canvas");
    stageEl.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    const { colorCanvas } = buildProceduralEarthCanvases();

    let alive = true;
    let rafId = 0;
    const start = performance.now();
    let revealed = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = (stageEl.clientWidth || window.innerWidth) * dpr;
      canvas.height = (stageEl.clientHeight || window.innerHeight) * dpr;
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const orbits = [
      { rx: 1.34, ry: 0.42, rot: -0.34, speed: 0.95, angle: 0.4 },
      { rx: 1.46, ry: 0.48, rot: 0.46, speed: -0.82, angle: 2.3 },
      { rx: 1.28, ry: 0.56, rot: 0.85, speed: 1.08, angle: 4.1 },
    ];

    const drawPlaneGlyph = (x, y, ang, scale) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.scale(scale, scale);
      ctx.fillStyle = "#f2d479";
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-4, -7);
      ctx.lineTo(-2, -1.5);
      ctx.lineTo(-9, -3);
      ctx.lineTo(-7, 0);
      ctx.lineTo(-9, 3);
      ctx.lineTo(-2, 1.5);
      ctx.lineTo(-4, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const tick = (now) => {
      if (!alive) return;
      const w = stageEl.clientWidth || window.innerWidth;
      const h = stageEl.clientHeight || window.innerHeight;
      const elapsed = (now - start) / 1000;

      if (elapsed > 1.0 && !revealed) {
        revealed = true;
        onCompleteTimeline();
      }

      const zoomScale = elapsed > 1.0 ? 1 - Math.min(1, (elapsed - 1.0) / 0.8) * 0.14 : 1;
      const R = Math.min(w, h) * 0.21 * zoomScale;
      const cx = w / 2;
      const cy = h / 2 - 14;

      ctx.clearRect(0, 0, w, h);

      // Compute orbiting plane coordinates
      const planeStates = orbits.map((o) => {
        o.angle += o.speed * 0.016;
        const lx = Math.cos(o.angle) * R * o.rx;
        const ly = Math.sin(o.angle) * R * o.ry;
        const depth = Math.sin(o.angle); // <0 behind Earth, >0 in front
        const px = cx + lx * Math.cos(o.rot) - ly * Math.sin(o.rot);
        const py = cy + lx * Math.sin(o.rot) + ly * Math.cos(o.rot);
        const na = o.angle + (o.speed >= 0 ? 0.05 : -0.05);
        const nlx = Math.cos(na) * R * o.rx;
        const nly = Math.sin(na) * R * o.ry;
        const npx = cx + nlx * Math.cos(o.rot) - nly * Math.sin(o.rot);
        const npy = cy + nlx * Math.sin(o.rot) + nly * Math.cos(o.rot);
        return { o, px, py, depth, heading: Math.atan2(npy - py, npx - px) };
      });

      // Back orbital rings & back planes
      orbits.forEach((o) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(o.rot);
        ctx.strokeStyle = "rgba(214, 161, 43, 0.32)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, R * o.rx, R * o.ry, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
      planeStates.filter((p) => p.depth < 0).forEach((p) => drawPlaneGlyph(p.px, p.py, p.heading, 0.88));

      // Earth sphere
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#060709";
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      const shift = ((elapsed * 28) % colorCanvas.width);
      ctx.drawImage(colorCanvas, cx - R - shift, cy - R, R * 4, R * 2);
      ctx.drawImage(colorCanvas, cx - R - shift + R * 4, cy - R, R * 4, R * 2);

      const shade = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.35, R * 0.1, cx, cy, R * 1.05);
      shade.addColorStop(0, "rgba(255, 226, 152, 0.16)");
      shade.addColorStop(0.55, "rgba(0,0,0,0.08)");
      shade.addColorStop(1, "rgba(0,0,0,0.72)");
      ctx.fillStyle = shade;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      ctx.restore();

      // Gold rim highlight
      ctx.strokeStyle = "rgba(214, 161, 43, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      // Front orbital rings & front planes
      orbits.forEach((o) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(o.rot);
        ctx.strokeStyle = "rgba(214, 161, 43, 0.48)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, R * o.rx, R * o.ry, 0, 0, Math.PI);
        ctx.stroke();
        ctx.restore();
      });
      planeStates.filter((p) => p.depth >= 0).forEach((p) => drawPlaneGlyph(p.px, p.py, p.heading, 1.12));

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }

  function loadThreeScript(timeoutMs) {
    if (window.THREE) return Promise.resolve(true);
    return new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js";
      s.async = true;
      const timer = setTimeout(() => resolve(false), timeoutMs);
      s.onload = () => {
        clearTimeout(timer);
        resolve(Boolean(window.THREE));
      };
      s.onerror = () => {
        clearTimeout(timer);
        resolve(false);
      };
      document.head.appendChild(s);
    });
  }

  async function runGlobalPreloader() {
    const preloader = document.getElementById("tph-preloader");
    if (!preloader) return;

    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      alreadySeen = false;
    }

    if (reducedMotion() || (alreadySeen && document.readyState === "complete")) {
      try {
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch {}
      preloader.remove();
      return;
    }

    ensurePreloaderMarkup();
    const stageEl = document.getElementById("tph-earth-stage");
    const brandEl = document.getElementById("tph-preloader-brand");
    const skipBtn = document.getElementById("tph-preloader-skip");

    let cleanupScene = null;
    let dismissed = false;

    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      try {
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch {}
      preloader.classList.add("is-done");
      setTimeout(() => {
        if (cleanupScene) cleanupScene();
        preloader.remove();
      }, 550);
    };

    skipBtn?.addEventListener("click", dismiss);

    const revealBrand = () => {
      brandEl?.classList.add("is-visible");
    };

    const threeReady = await loadThreeScript(450);
    if (dismissed) return;

    if (threeReady) {
      cleanupScene = startThreeScene(stageEl, revealBrand);
    }
    if (!cleanupScene) {
      cleanupScene = startCanvasFallback(stageEl, revealBrand);
    }

    const minShowMs = alreadySeen ? 250 : 2150;
    const startMs = performance.now();

    const tryExit = () => {
      const elapsed = performance.now() - startMs;
      const waitMore = Math.max(0, minShowMs - elapsed);
      setTimeout(dismiss, waitMore);
    };

    if (document.readyState === "complete") {
      tryExit();
    } else {
      window.addEventListener("load", tryExit, { once: true });
      setTimeout(dismiss, 3400);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runGlobalPreloader);
  } else {
    runGlobalPreloader();
  }
})();
