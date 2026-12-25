/* =========================================================================
 * Krish Armurwar — Data Science Portfolio (app.js)
 * Editorial konrad.design-inspired UI driven by ./data/portfolio.json
 * ========================================================================= */
(() => {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  let DATA = null;
  let activeCategory = "ALL";
  let evMetric = "mape";
  let churnContract = "Month-to-month";
  let churnInternet = "Fiber optic";
  let briefTopic = "DS / ML Internship";

  const EV_DATA = {
    mape: { label: "MAPE (%)", unit: "%", delta: "−49.8%", values: [
      { name: "Baseline (Last Week)", val: 10.45, best: false },
      { name: "Linear Regression", val: 6.51, best: false },
      { name: "LightGBM (1-hr ahead)", val: 5.25, best: true }
    ]},
    wape: { label: "WAPE (%)", unit: "%", delta: "−54.4%", values: [
      { name: "Baseline (Last Week)", val: 10.26, best: false },
      { name: "Linear Regression", val: 5.79, best: false },
      { name: "LightGBM (1-hr ahead)", val: 4.68, best: true }
    ]},
    mae: { label: "MAE (kWh)", unit: " kWh", delta: "−54.4%", values: [
      { name: "Baseline (Last Week)", val: 6944.7, best: false },
      { name: "Linear Regression", val: 3919.8, best: false },
      { name: "LightGBM (1-hr ahead)", val: 3169.3, best: true }
    ]},
    rmse: { label: "RMSE (kWh)", unit: " kWh", delta: "−57.8%", values: [
      { name: "Baseline (Last Week)", val: 9953.2, best: false },
      { name: "Linear Regression", val: 5135.5, best: false },
      { name: "LightGBM (1-hr ahead)", val: 4196.5, best: true }
    ]}
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  let toastTimer;
  function showToast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2500);
  }

  async function copyText(text, msg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(msg);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast(msg);
    }
  }

  /* ---------------------------------------------------------------------
   * Character-scramble hover effect (konrad.design signature)
   * --------------------------------------------------------------------- */
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/→+";
  function attachScramble() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    $$(".scramble").forEach((el) => {
      if (el.dataset.scrambleBound) return;
      el.dataset.scrambleBound = "1";
      const original = el.dataset.text || el.textContent.trim();
      el.dataset.text = original;
      let timer = null;
      el.addEventListener("mouseenter", () => {
        clearInterval(timer);
        let frame = 0;
        timer = setInterval(() => {
          el.textContent = original
            .split("")
            .map((ch, idx) => {
              if (ch === " " || ch === "→" || ch === "↗") return ch;
              if (idx < frame / 2) return original[idx];
              return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
            })
            .join("");
          frame++;
          if (frame > original.length * 2 + 2) {
            clearInterval(timer);
            el.textContent = original;
          }
        }, 24);
      });
      el.addEventListener("mouseleave", () => {
        clearInterval(timer);
        el.textContent = original;
      });
    });
  }

  /* ---------------------------------------------------------------------
   * Isolated, Stable 3D Connected Data Globe (Hero slot only)
   * Zero auto-rotation, zero scroll-sliding, zero pulsing/flying dots.
   * Drag inside #hero-globe-box to rotate manually; stays put when released.
   * --------------------------------------------------------------------- */
  function initDataGlobe3D() {
    const box = $("#hero-globe-box");
    const canvas = $("#data-globe-canvas");
    const hudPx = $("#hud-px");
    const hudSection = $("#hud-section");

    // Lightweight scroll HUD updater (active section + PX scrolled)
    const sectionMeta = [
      { id: "top", num: "01", label: "HERO" },
      { id: "projects", num: "02", label: "SELECTED WORK" },
      { id: "lab", num: "03", label: "LIVE LAB" },
      { id: "certificates", num: "04", label: "CERTIFICATES" },
      { id: "about", num: "05", label: "ABOUT" },
      { id: "notes", num: "06", label: "FIELD NOTES" },
      { id: "contact", num: "07", label: "CONTACT" },
    ];
    function updateHud() {
      const sy = window.scrollY;
      const vh = Math.max(window.innerHeight, 1);
      if (hudPx) hudPx.textContent = `${Math.round(sy).toLocaleString()} PX`;
      let active = sectionMeta[0];
      for (const s of sectionMeta) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= vh * 0.48) active = s;
      }
      if (hudSection) {
        hudSection.innerHTML = `<span class="idx">(${active.num})</span> ${active.label}`;
      }
    }
    window.addEventListener("scroll", updateHud, { passive: true });
    updateHud();

    if (!box || !canvas) return;
    const ctx = canvas.getContext("2d");

    // Fibonacci sphere nodes
    const N = 96;
    const nodes = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const isHub = i % 9 === 0 || i === 14 || i === 41 || i === 73;
      nodes.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r, isHub });
    }

    // Nearest-neighbor 3D graph edges
    const edges = [];
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const dist = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y, nodes[i].z - nodes[j].z);
        if (dist < 0.44) {
          edges.push({ a: i, b: j, isHubEdge: nodes[i].isHub || nodes[j].isHub });
        }
      }
    }

    // Long-range static curved hub arcs
    const hubs = nodes.map((n, i) => (n.isHub ? i : -1)).filter((i) => i >= 0);
    const arcs = [];
    for (let k = 0; k < hubs.length; k++) {
      const a = hubs[k];
      const b = hubs[(k * 4 + 3) % hubs.length];
      if (a !== b) arcs.push({ a, b });
    }

    // Two clean tilted orbital rings
    const rings = [
      { radius: 1.2, tiltX: 0.48, tiltZ: -0.26, accent: true },
      { radius: 1.32, tiltX: -0.68, tiltZ: 0.34, accent: false },
    ];

    let w = 340, h = 290, dpr = 1;
    let rotX = 0.28, rotY = -0.42;
    let isDragging = false, lastX = 0, lastY = 0;

    function project3D(px, py, pz, cx, cy, scale) {
      const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
      const x1 = px * cosY - pz * sinY;
      const z1 = px * sinY + pz * cosY;

      const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
      const y2 = py * cosX - z1 * sinX;
      const z2 = py * sinX + z1 * cosX;

      const fov = 3.4;
      const p = fov / (fov - z2);
      return { x: cx + x1 * scale * p, y: cy + y2 * scale * p, z: z2, p };
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.5;
      const cy = h * 0.47;
      const rad = Math.min(w, h) * 0.33;

      // Subtle static orbital rings
      rings.forEach((ring, ri) => {
        ctx.beginPath();
        for (let s = 0; s <= 80; s++) {
          const ang = (s / 80) * Math.PI * 2;
          const rx = Math.cos(ang) * ring.radius;
          const rz = Math.sin(ang) * ring.radius;
          const y1 = -rz * Math.sin(ring.tiltX);
          const z1 = rz * Math.cos(ring.tiltX);
          const x2 = rx * Math.cos(ring.tiltZ) - y1 * Math.sin(ring.tiltZ);
          const y2 = rx * Math.sin(ring.tiltZ) + y1 * Math.cos(ring.tiltZ);
          const pt = project3D(x2, y2, z1, cx, cy, rad);
          s === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = ring.accent ? "rgba(255, 186, 25, 0.42)" : "rgba(237, 236, 231, 0.16)";
        ctx.lineWidth = ring.accent ? 1.2 : 0.9;
        if (ri === 1) ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      const proj = nodes.map((n) => ({ ...project3D(n.x, n.y, n.z, cx, cy, rad), isHub: n.isHub }));

      // Graph edges
      for (const e of edges) {
        const a = proj[e.a], b = proj[e.b];
        const depth = (a.z + b.z) * 0.5;
        const vis = Math.max(0.08, (depth + 1.1) / 2.1);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = e.isHubEdge
          ? `rgba(255, 186, 25, ${(vis * 0.42).toFixed(3)})`
          : `rgba(237, 236, 231, ${(vis * 0.24).toFixed(3)})`;
        ctx.lineWidth = e.isHubEdge ? 1.05 : 0.7;
        ctx.stroke();
      }

      // Static curved hub arcs (no flying dots)
      for (const arc of arcs) {
        const na = nodes[arc.a], nb = nodes[arc.b];
        const mx = (na.x + nb.x) * 0.5;
        const my = (na.y + nb.y) * 0.5;
        const mz = (na.z + nb.z) * 0.5;
        const ml = Math.hypot(mx, my, mz) || 1;
        const cp = project3D((mx / ml) * 1.32, (my / ml) * 1.32, (mz / ml) * 1.32, cx, cy, rad);
        const pa = proj[arc.a], pb = proj[arc.b];
        const vis = Math.max(0.1, ((pa.z + pb.z + cp.z) / 3 + 1.15) / 2.2);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.quadraticCurveTo(cp.x, cp.y, pb.x, pb.y);
        ctx.strokeStyle = `rgba(255, 186, 25, ${(vis * 0.34).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Depth-sorted static nodes (no pulsing)
      [...proj].sort((a, b) => a.z - b.z).forEach((n) => {
        const vis = Math.max(0.18, (n.z + 1.15) / 2.15);
        if (n.isHub) {
          ctx.fillStyle = `rgba(255, 186, 25, ${(vis * 0.26).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 6.2 * n.p, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(255, 186, 25, ${Math.min(1, vis * 1.1).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 3.0 * n.p, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(237, 236, 231, ${(vis * 0.72).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, Math.max(1.1, 1.75 * n.p), 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    function resize() {
      const rect = box.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(rect.width, 1);
      h = Math.max(rect.height, 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    // Manual drag-only rotation (stops immediately on release — completely stable!)
    box.addEventListener("pointerdown", (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      box.classList.add("dragging");
      box.setPointerCapture(e.pointerId);
    });
    box.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      rotY += dx * 0.0085;
      rotX = Math.max(-1.25, Math.min(1.25, rotX + dy * 0.0085));
      draw();
    });
    const endDrag = () => {
      isDragging = false;
      box.classList.remove("dragging");
    };
    box.addEventListener("pointerup", endDrag);
    box.addEventListener("pointercancel", endDrag);

    window.addEventListener("resize", resize);
    resize();
  }

  /* ---------------------------------------------------------------------
   * Renderers
   * --------------------------------------------------------------------- */
  function renderHero() {
    const p = DATA.profile;
    document.title = `${p.name} · Data Science & ML`;
    $("#hero-headline").textContent = p.headline;
    $("#hero-github-link").href = p.github;
    $("#footer-email-link").href = `mailto:${p.email}`;
    $("#footer-email-link").textContent = p.email;
    $("#drawer-email-link").href = `mailto:${p.email}`;
    $("#drawer-email-link").textContent = p.email;
    $("#about-bio-primary").textContent = p.bio;
    $("#about-location").textContent = p.location;

    $("#hero-ledger").innerHTML = (DATA.stats || [])
      .map(
        (s) => `
        <div class="ledger-cell">
          <div class="ledger-val">${esc(s.value)}</div>
          <div class="ledger-lbl">${esc(s.label)}</div>
          <div class="ledger-detail">${esc(s.detail)}</div>
        </div>`
      )
      .join("");
  }

  function renderProjectFilters() {
    const cats = ["ALL", ...new Set((DATA.projects || []).map((p) => p.category.toUpperCase()))];
    $("#project-filters").innerHTML = cats
      .map(
        (c) =>
          `<button type="button" role="tab" aria-selected="${c === activeCategory}" data-cat="${esc(c)}" class="filter-btn ${
            c === activeCategory ? "active" : ""
          }">${esc(c)}</button>`
      )
      .join("");
  }

  function renderProjects() {
    const list = (DATA.projects || []).filter(
      (p) => activeCategory === "ALL" || p.category.toUpperCase() === activeCategory
    );
    $("#projects-list").innerHTML = list
      .map(
        (p) => `
        <button type="button" data-open-project="${esc(p.id)}" class="work-row">
          <span class="work-row-idx">(${esc(p.number)})</span>
          <div class="work-row-main">
            <h3 class="work-row-title">${esc(p.title)}</h3>
            <span class="work-row-sub">${esc(p.subtitle)}</span>
          </div>
          <div class="work-row-thumb">
            <img src="${esc(p.coverImage)}" alt="${esc(p.coverAlt)}" loading="lazy" />
          </div>
          <div class="work-row-meta">
            <span class="work-row-metric">${esc(p.heroMetric)}</span>
            <span class="work-row-cat">${esc(p.category)} — ${esc(p.year)} →</span>
          </div>
        </button>`
      )
      .join("");

    $("#repos-table").innerHTML = (DATA.repos || [])
      .map(
        (r) => `
        <div class="repo-row">
          <span class="repo-name">${esc(r.name)}</span>
          <span class="repo-desc">${esc(r.desc)}</span>
          <span class="repo-lang">${esc(r.lang)}</span>
          <div class="repo-links">
            ${r.live ? `<a href="${esc(r.live)}" target="_blank" rel="noopener noreferrer">LIVE ↗</a>` : ""}
            <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">CODE ↗</a>
          </div>
        </div>`
      )
      .join("");
  }

  function renderEvLab() {
    const cfg = EV_DATA[evMetric];
    $("#ev-metric-active-lbl").textContent = cfg.label;
    $("#ev-hero-delta").textContent = cfg.delta;
    const maxV = Math.max(...cfg.values.map((v) => v.val));

    $("#ev-bars").innerHTML = cfg.values
      .map((v) => {
        const pct = (v.val / maxV) * 100;
        return `
        <div class="bar-row">
          <div class="bar-label-row">
            <span>${esc(v.name)}</span>
            <strong>${v.val.toLocaleString()}${cfg.unit}</strong>
          </div>
          <div class="bar-track">
            <div class="bar-fill ${v.best ? "best" : ""}" style="width:${pct.toFixed(1)}%"></div>
          </div>
        </div>`;
      })
      .join("");

    $("#ev-summary-grid").innerHTML = `
      <div class="kv-cell"><div class="kv-label">Zones / Stations</div><div class="kv-val">275 / 1,362</div></div>
      <div class="kv-cell"><div class="kv-label">Unseen Test Hours</div><div class="kv-val">672 hrs</div></div>
      <div class="kv-cell"><div class="kv-label">Peak Window</div><div class="kv-val">00:00–07:00</div></div>
      <div class="kv-cell"><div class="kv-label">p10–p90 Coverage</div><div class="kv-val">62.6%</div></div>
    `;
  }

  function renderChurnLab() {
    const tenure = Number($("#churn-tenure").value);
    const charges = Number($("#churn-charges").value);
    $("#churn-tenure-val").textContent = `${tenure} ${tenure === 1 ? "month" : "months"}`;
    $("#churn-charges-val").textContent = `$${charges} / mo`;
    $("#churn-internet-val").textContent = churnInternet === "No" ? "None" : churnInternet;

    const histRates = { "Month-to-month": "42.7%", "One year": "11.3%", "Two year": "2.8%" };
    $("#churn-contract-rate").textContent = `${histRates[churnContract]} historical churn`;

    // Log-odds heuristic aligned to real IBM Telco EDA + Logistic Regression drivers
    let z = -0.35;
    const factors = [];

    if (churnContract === "Month-to-month") { z += 1.05; factors.push(["Month-to-month contract", "+High Risk", true]); }
    else if (churnContract === "One year") { z -= 0.45; factors.push(["One-year contract", "−Lower Risk", false]); }
    else { z -= 1.45; factors.push(["Two-year contract", "−Strong Retention", false]); }

    if (tenure <= 12) { z += 0.65; factors.push([`Early tenure (${tenure} mo)`, "+Raises Risk", true]); }
    else if (tenure >= 36) { z -= 0.78; factors.push([`Long tenure (${tenure} mo)`, "−Strong Retention", false]); }
    else { z -= 0.12; factors.push([`Mid tenure (${tenure} mo)`, "−Slightly Safer", false]); }

    if (churnInternet === "Fiber optic") { z += 0.55; factors.push(["Fiber optic plan", "+Raises Risk", true]); }
    else if (churnInternet === "DSL") { z -= 0.18; factors.push(["DSL plan", "−Lower Risk", false]); }
    else { z -= 0.75; factors.push(["No internet add-on", "−Lower Risk", false]); }

    if (charges >= 80) { z += 0.35; factors.push([`Higher monthly bill ($${charges})`, "+Raises Risk", true]); }
    else if (charges <= 40) { z -= 0.25; factors.push([`Lower monthly bill ($${charges})`, "−Lower Risk", false]); }

    const prob = Math.max(0.03, Math.min(0.95, 1 / (1 + Math.exp(-z))));
    const pct = Math.round(prob * 100);

    $("#churn-score-num").textContent = `${pct}%`;
    const badge = $("#churn-risk-badge");
    const fill = $("#churn-meter-fill");
    fill.style.width = `${pct}%`;

    if (pct >= 55) {
      badge.textContent = "HIGH RISK";
      badge.className = "badge-risk high";
      fill.style.background = "var(--danger)";
    } else if (pct >= 30) {
      badge.textContent = "MEDIUM RISK";
      badge.className = "badge-risk mid";
      fill.style.background = "#b45309";
    } else {
      badge.textContent = "LOW RISK";
      badge.className = "badge-risk low";
      fill.style.background = "var(--ok)";
    }

    $("#churn-factors-list").innerHTML = factors
      .map(
        ([lbl, val, isUp]) =>
          `<li><span>${esc(lbl)}</span><span class="${isUp ? "factor-up" : "factor-down"}">${esc(val)}</span></li>`
      )
      .join("");
  }

  function renderCertificates() {
    const certs = DATA.certificates || [];
    $("#certs-grid").innerHTML = certs
      .map(
        (c) => `
        <article class="cert-card">
          <button type="button" class="cert-thumb-btn" data-open-cert="${esc(c.id)}" aria-label="Preview ${esc(c.issuer)} certificate">
            <img src="${esc(c.preview)}" alt="${esc(c.issuer)} ${esc(c.title)} Certificate" loading="lazy" />
          </button>
          <div class="cert-body">
            <div class="cert-meta-row">
              <span class="idx">(${esc(c.number)}) ${esc(c.issuer.toUpperCase())}</span>
              <span class="mono-label tb-dim">${esc(c.platform)} · ${esc(c.date.replace(", ", " "))}</span>
            </div>
            <h3 class="cert-title">${esc(c.title)}</h3>
            <p class="cert-desc">${esc(c.description)}</p>
            <div class="cert-tasks">
              ${(c.tasks || []).map((t) => `<span class="cert-task">${esc(t)}</span>`).join("")}
            </div>
            <div class="cert-code">VERIFICATION ID: ${esc(c.enrollmentCode)}</div>
            <div class="cert-actions">
              <button type="button" data-open-cert="${esc(c.id)}" class="btn btn-amber btn-sm">PREVIEW ↗</button>
              <a href="${esc(c.pdf)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-light btn-sm">OPEN PDF →</a>
            </div>
          </div>
        </article>`
      )
      .join("");
  }

  function renderAboutSkillsJourney() {
    $("#skills-steps").innerHTML = (DATA.skills || [])
      .map(
        (g, idx) => `
        <div class="step-item">
          <div class="step-head">
            <span class="step-num">${String(idx + 1).padStart(2, "0")}</span>
            <h3 class="step-name">${esc(g.group)}</h3>
          </div>
          <ul class="step-items">
            ${(g.items || []).map((it) => `<li><strong>${esc(it.name)}</strong><span>${esc(it.note)}</span></li>`).join("")}
          </ul>
        </div>`
      )
      .join("");

    $("#journey-timeline").innerHTML = (DATA.journey || [])
      .map(
        (j) => `
        <div class="journey-row">
          <div>
            <span class="journey-period">${esc(j.period)}</span>
            <span class="journey-tag">${esc(j.tag)}</span>
          </div>
          <div>
            <h3 class="journey-role">${esc(j.role)}</h3>
            <div class="journey-org">${esc(j.org)}</div>
            <p class="journey-summary">${esc(j.summary)}</p>
          </div>
        </div>`
      )
      .join("");
  }

  function renderNotes() {
    $("#notes-list").innerHTML = (DATA.notes || [])
      .map(
        (n, idx) => `
        <button type="button" data-open-note="${esc(n.id)}" class="note-row">
          <span class="idx">(${String(idx + 1).padStart(2, "0")})</span>
          <div>
            <h3 class="note-row-title">${esc(n.title)}</h3>
            <p class="note-row-excerpt">${esc(n.excerpt)}</p>
          </div>
          <span class="note-row-meta">${esc(n.tag)} · ${esc(n.readTime)} →</span>
        </button>`
      )
      .join("");
  }

  function renderResume() {
    const p = DATA.profile;
    const certs = DATA.certificates || [];
    $("#print-resume-area").innerHTML = `
      <div class="rs-head">
        <div>
          <h2>${esc(p.name)}</h2>
          <div>${esc(p.degree)} · ${esc(p.college)} (${esc(p.graduation)})</div>
        </div>
        <div style="text-align:right;font-family:var(--font-mono);font-size:11.5px;">
          <div>${esc(p.email)}</div>
          <div>github.com/${esc(p.githubHandle)}</div>
          <div>${esc(p.location)}</div>
        </div>
      </div>

      <section class="rs-sec">
        <h3>Summary</h3>
        <p style="margin:0">${esc(p.bio)}</p>
      </section>

      <section class="rs-sec">
        <h3>Projects</h3>
        ${(DATA.projects || []).map((pr) => `
          <div class="rs-item">
            <div class="rs-row"><span>${esc(pr.title)} (${esc(pr.stack.slice(0, 4).join(", "))})</span><span>${esc(pr.heroMetric)}</span></div>
            <p style="margin:2px 0 0">${esc(pr.summary)}</p>
          </div>`).join("")}
      </section>

      <section class="rs-sec">
        <h3>Certificates (Forage Job Simulations)</h3>
        ${certs.map((c) => `
          <div class="rs-item">
            <div class="rs-row"><span>${esc(c.issuer)} — ${esc(c.title)}</span><span>${esc(c.date)}</span></div>
            <p style="margin:2px 0 0">${esc(c.description)}</p>
          </div>`).join("")}
      </section>

      <section class="rs-sec">
        <h3>Technical Skills</h3>
        <p style="margin:0">${(DATA.skills || []).map((g) => `<strong>${esc(g.group)}:</strong> ${g.items.map((i) => esc(i.name)).join(", ")}`).join(" · ")}</p>
      </section>
    `;
  }

  /* ---------------------------------------------------------------------
   * Modals & Slide-Over Drawer
   * --------------------------------------------------------------------- */
  function openProjectModal(id) {
    const p = (DATA.projects || []).find((x) => x.id === id);
    if (!p) return;
    $("#pm-kicker").textContent = `(${p.number}) ${p.category.toUpperCase()} · ${p.year} · ${p.status}`;
    $("#pm-title").textContent = p.title;

    const gallery = p.gallery || [{ src: p.coverImage, caption: p.coverAlt }];
    const tbl = p.resultsTable;

    $("#pm-body").innerHTML = `
      <div class="pm-metrics">
        <div class="pm-stat"><div class="pm-stat-val">${esc(p.heroMetric)}</div><div class="pm-stat-lbl">${esc(p.heroMetricLabel)}</div></div>
        ${(p.secondaryMetrics || []).slice(0, 3).map((m) => `<div class="pm-stat"><div class="pm-stat-val">${esc(m.value)}</div><div class="pm-stat-lbl">${esc(m.label)}</div></div>`).join("")}
      </div>

      <div class="pm-gallery">
        <div class="pm-gallery-main"><img id="pm-active-img" src="${esc(gallery[0].src)}" alt="${esc(gallery[0].caption)}" /></div>
        <div id="pm-active-cap" class="pm-gallery-cap">${esc(gallery[0].caption)}</div>
        ${gallery.length > 1 ? `<div class="pm-thumbs">${gallery.map((g, idx) => `<button type="button" class="pm-thumb ${idx === 0 ? "active" : ""}" data-gidx="${idx}"><img src="${esc(g.src)}" alt="" /></button>`).join("")}</div>` : ""}
      </div>

      ${tbl ? `
        <div class="pm-table-wrap">
          <p class="mono-label tb-dim" style="margin:0 0 8px">${esc(tbl.caption)}</p>
          <table class="pm-table">
            <thead><tr>${tbl.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>
            <tbody>${tbl.rows.map((r, ri) => `<tr class="${ri === tbl.highlightRow ? "hl" : ""}">${r.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
          </table>
        </div>` : ""}

      <div class="pm-pipeline">
        ${(p.pipeline || []).map((s) => `<div class="pm-pipe-step"><strong>${esc(s.step)}</strong><span>${esc(s.desc)}</span></div>`).join("")}
      </div>

      <div class="pm-text-grid">
        <div class="pm-text-block"><h4>Problem</h4><p>${esc(p.problem)}</p></div>
        <div class="pm-text-block"><h4>Dataset</h4><p>${esc(p.dataset)}</p></div>
        <div class="pm-text-block"><h4>Approach</h4><p>${esc(p.approach)}</p></div>
        <div class="pm-text-block"><h4>Key Finding</h4><p>${esc(p.finding)}</p></div>
      </div>

      <div class="pm-code-box">
        <div class="pm-code-head">
          <span>${esc(p.filename || "code.py")}</span>
          <button type="button" id="pm-copy-code" class="btn btn-outline-light btn-sm">COPY</button>
        </div>
        <pre id="pm-code-pre">${esc(p.code)}</pre>
      </div>

      <div class="pm-links">
        ${p.links?.github ? `<a href="${esc(p.links.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-amber btn-sm">GITHUB REPO ↗</a>` : ""}
        ${p.links?.notebook ? `<a href="${esc(p.links.notebook)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-light btn-sm">NOTEBOOK ↗</a>` : ""}
        ${p.links?.demo ? `<a href="${esc(p.links.demo)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-light btn-sm">LIVE DEMO ↗</a>` : ""}
        ${p.links?.app ? `<a href="${esc(p.links.app)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-light btn-sm">STREAMLIT APP ↗</a>` : ""}
      </div>
    `;

    $$("[data-gidx]", $("#pm-body")).forEach((btn) => {
      btn.addEventListener("click", () => {
        const g = gallery[Number(btn.dataset.gidx)];
        $("#pm-active-img").src = g.src;
        $("#pm-active-img").alt = g.caption;
        $("#pm-active-cap").textContent = g.caption;
        $$(".pm-thumb", $("#pm-body")).forEach((t) => t.classList.remove("active"));
        btn.classList.add("active");
      });
    });

    $("#pm-copy-code")?.addEventListener("click", () => copyText(p.code, "Code copied"));

    $("#project-modal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function openCertModal(id) {
    const c = (DATA.certificates || []).find((x) => x.id === id);
    if (!c) return;
    $("#cm-kicker").textContent = `(${c.number}) ${c.issuer.toUpperCase()} · ISSUED BY ${c.platform.toUpperCase()}`;
    $("#cm-title").textContent = c.title;
    $("#cm-img").src = c.preview;
    $("#cm-img").alt = `${c.issuer} ${c.title} Certificate`;
    $("#cm-desc").textContent = c.description;
    $("#cm-meta").innerHTML = `
      <span>DATE: ${esc(c.date)}</span>
      <span>ENROLMENT CODE: ${esc(c.enrollmentCode)}</span>
      <span>USER CODE: ${esc(c.userCode)}</span>
    `;
    $("#cm-pdf-link").href = c.pdf;
    $("#cert-modal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function openNoteModal(id) {
    const n = (DATA.notes || []).find((x) => x.id === id);
    if (!n) return;
    $("#nm-kicker").textContent = `${n.tag.toUpperCase()} · ${n.date} · ${n.readTime}`;
    $("#nm-title").textContent = n.title;
    $("#nm-body").innerHTML = `
      ${(n.body || []).map((para) => `<p class="nm-para">${esc(para)}</p>`).join("")}
      ${n.formula ? `<div class="nm-formula">${esc(n.formula)}</div>` : ""}
      ${n.code ? `<div class="pm-code-box"><div class="pm-code-head"><span>SNIPPET.PY</span></div><pre>${esc(n.code)}</pre></div>` : ""}
    `;
    $("#note-modal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function openResume() {
    renderResume();
    $("#resume-modal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function openBrief() {
    $("#brief-drawer").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeAll() {
    ["#project-modal", "#cert-modal", "#note-modal", "#resume-modal", "#brief-drawer"].forEach((s) =>
      $(s)?.classList.add("hidden")
    );
    document.body.style.overflow = "";
  }

  /* ---------------------------------------------------------------------
   * Event Wiring
   * --------------------------------------------------------------------- */
  function wireEvents() {
    // Mobile nav toggle
    const mobileBtn = $("#mobile-menu-btn");
    const mobileNav = $("#mobile-nav");
    mobileBtn.addEventListener("click", () => {
      const open = mobileNav.classList.toggle("open");
      mobileBtn.setAttribute("aria-expanded", String(open));
      $("#mobile-menu-label").textContent = open ? "CLOSE ×" : "MENU ↓";
    });
    $$(".mobile-nav-link").forEach((el) =>
      el.addEventListener("click", () => {
        mobileNav.classList.remove("open");
        mobileBtn.setAttribute("aria-expanded", "false");
        $("#mobile-menu-label").textContent = "MENU ↓";
      })
    );

    // Filter projects
    $("#project-filters").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat]");
      if (!btn) return;
      activeCategory = btn.dataset.cat;
      renderProjectFilters();
      renderProjects();
    });

    // Global delegated clicks
    document.addEventListener("click", (e) => {
      const pBtn = e.target.closest("[data-open-project]");
      if (pBtn) openProjectModal(pBtn.dataset.openProject);

      const cBtn = e.target.closest("[data-open-cert]");
      if (cBtn) openCertModal(cBtn.dataset.openCert);

      const nBtn = e.target.closest("[data-open-note]");
      if (nBtn) openNoteModal(nBtn.dataset.openNote);
    });

    // Lab tabs
    $("#lab-tab-ev").addEventListener("click", () => {
      $("#lab-tab-ev").classList.add("active");
      $("#lab-tab-churn").classList.remove("active");
      $("#lab-panel-ev").classList.remove("hidden");
      $("#lab-panel-churn").classList.add("hidden");
    });
    $("#lab-tab-churn").addEventListener("click", () => {
      $("#lab-tab-churn").classList.add("active");
      $("#lab-tab-ev").classList.remove("active");
      $("#lab-panel-churn").classList.remove("hidden");
      $("#lab-panel-ev").classList.add("hidden");
      renderChurnLab();
    });

    // Lab controls
    $("#ev-metric-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ev-metric]");
      if (!btn) return;
      evMetric = btn.dataset.evMetric;
      $$("#ev-metric-chips .chip-dark").forEach((c) => c.classList.toggle("active", c === btn));
      renderEvLab();
    });
    $("#churn-contract-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-contract]");
      if (!btn) return;
      churnContract = btn.dataset.contract;
      $$("#churn-contract-chips .chip-dark").forEach((c) => c.classList.toggle("active", c === btn));
      renderChurnLab();
    });
    $("#churn-internet-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-internet]");
      if (!btn) return;
      churnInternet = btn.dataset.internet;
      $$("#churn-internet-chips .chip-dark").forEach((c) => c.classList.toggle("active", c === btn));
      renderChurnLab();
    });
    $("#churn-tenure").addEventListener("input", renderChurnLab);
    $("#churn-charges").addEventListener("input", renderChurnLab);

    // Copy email
    $("#copy-email-hero").addEventListener("click", () => copyText(DATA.profile.email, "Email copied"));
    $("#copy-email-footer").addEventListener("click", () => copyText(DATA.profile.email, "Email copied"));

    // Modals & Drawer triggers
    ["#open-brief-top", "#open-brief-cta", "#mobile-brief-btn"].forEach((s) => $(s)?.addEventListener("click", openBrief));
    ["#open-resume-top", "#open-resume-cta", "#footer-resume-btn", "#mobile-resume-btn"].forEach((s) => $(s)?.addEventListener("click", openResume));
    ["#pm-close", "#cm-close", "#nm-close", "#rm-close", "#brief-close"].forEach((s) => $(s)?.addEventListener("click", closeAll));
    $("#print-resume-btn").addEventListener("click", () => window.print());

    ["#project-modal", "#cert-modal", "#note-modal", "#resume-modal", "#brief-drawer"].forEach((s) => {
      $(s).addEventListener("click", (e) => {
        if (e.target === $(s)) closeAll();
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAll();
    });

    // Brief drawer chips + form
    $("#bf-topics").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-topic]");
      if (!btn) return;
      briefTopic = btn.dataset.topic;
      $$("#bf-topics .brief-chip").forEach((c) => c.classList.toggle("active", c === btn));
    });

    const buildDraft = () => {
      const n = $("#bf-name").value.trim();
      const em = $("#bf-email").value.trim();
      const msg = $("#bf-message").value.trim();
      const err = $("#bf-error");
      if (!n || !em || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) || msg.length < 8) {
        err.textContent = "Please fill in your name, a valid email, and a short message.";
        err.classList.remove("hidden");
        return null;
      }
      err.classList.add("hidden");
      return {
        subject: `[${briefTopic}] Hello Krish — from ${n}`,
        body: `Hi Krish,\n\n${msg}\n\nBest,\n${n}\n${em}`
      };
    };

    $("#bf-copy-btn").addEventListener("click", () => {
      const d = buildDraft();
      if (d) copyText(`To: ${DATA.profile.email}\nSubject: ${d.subject}\n\n${d.body}`, "Draft copied");
    });

    $("#brief-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const d = buildDraft();
      if (!d) return;
      const mailto = `mailto:${encodeURIComponent(DATA.profile.email)}?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(d.body)}`;
      window.open(mailto, "_blank");
      showToast("Opening email composer");
    });
  }

  async function init() {
    try {
      const res = await fetch("./data/portfolio.json?v=" + Date.now(), { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      DATA = await res.json();
    } catch (err) {
      $("#main-content").innerHTML = `<div class="wrap" style="padding:140px 24px"><h1 style="font-size:2rem">Open with Live Server</h1><p class="mono tb-dim">Could not load <code>data/portfolio.json</code> (${esc(err.message)}). Run via VS Code Live Server or GitHub Pages.</p></div>`;
      return;
    }

    renderHero();
    renderProjectFilters();
    renderProjects();
    renderEvLab();
    renderChurnLab();
    renderCertificates();
    renderAboutSkillsJourney();
    renderNotes();
    wireEvents();
    attachScramble();
    initDataGlobe3D();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
