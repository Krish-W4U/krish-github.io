/* ==========================================================================
   krishbuildsW4U — App Logic
   Reads ./data/portfolio.json and renders real GitHub projects & demos
   ========================================================================== */

(function () {
  "use strict";

  const EV_METRICS = {
    mape: {
      label: "MAPE (%)",
      delta: "−49.8%",
      max: 11.5,
      rows: [
        { name: "Baseline (last week)", val: 10.45, text: "10.45%" },
        { name: "Linear Regression", val: 6.51, text: "6.51%" },
        { name: "LightGBM (1h ahead)", val: 5.25, text: "5.25%", best: true }
      ]
    },
    wape: {
      label: "WAPE (%)",
      delta: "−54.4%",
      max: 11.5,
      rows: [
        { name: "Baseline (last week)", val: 10.26, text: "10.26%" },
        { name: "Linear Regression", val: 5.79, text: "5.79%" },
        { name: "LightGBM (1h ahead)", val: 4.68, text: "4.68%", best: true }
      ]
    },
    mae: {
      label: "MAE (kWh)",
      delta: "−54.4%",
      max: 7600,
      rows: [
        { name: "Baseline (last week)", val: 6944.7, text: "6,944.7 kWh" },
        { name: "Linear Regression", val: 3919.8, text: "3,919.8 kWh" },
        { name: "LightGBM (1h ahead)", val: 3169.3, text: "3,169.3 kWh", best: true }
      ]
    },
    rmse: {
      label: "RMSE (kWh)",
      delta: "−57.8%",
      max: 10800,
      rows: [
        { name: "Baseline (last week)", val: 9953.2, text: "9,953.2 kWh" },
        { name: "Linear Regression", val: 5135.5, text: "5,135.5 kWh" },
        { name: "LightGBM (1h ahead)", val: 4196.5, text: "4,196.5 kWh", best: true }
      ]
    }
  };

  let state = {
    data: null,
    filter: "All",
    evMetric: "mape",
    churn: { contract: "mtm", tenure: 8, charges: 85, net: "fiber" }
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function toast(msg) {
    const box = $("#toasts");
    if (!box) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }

  async function copy(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      toast(label || "Copied");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); toast(label || "Copied"); } catch { toast("Copy failed"); }
      ta.remove();
    }
  }

  /* Theme */
  function syncIcons() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    $("#icon-moon").style.display = dark ? "none" : "block";
    $("#icon-sun").style.display = dark ? "block" : "none";
  }

  function initTheme() {
    syncIcons();
    $("#theme-btn")?.addEventListener("click", () => {
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      if (dark) {
        document.documentElement.removeAttribute("data-theme");
        localStorage.setItem("krishbuildsw4u_theme", "light");
      } else {
        document.documentElement.setAttribute("data-theme", "dark");
        localStorage.setItem("krishbuildsw4u_theme", "dark");
      }
      syncIcons();
    });
  }

  /* Mobile Nav */
  function initMenu() {
    const btn = $("#menu-btn");
    const drawer = $("#mobile-drawer");
    btn?.addEventListener("click", () => {
      const open = drawer.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
    });
    $$("a", drawer).forEach((a) => a.addEventListener("click", () => {
      drawer.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    }));
  }

  /* Scroll spy */
  function initSpy() {
    const links = $$(".nav a");
    const secs = $$("main section[id]");
    const io = new IntersectionObserver((entries) => {
      const top = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!top) return;
      links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${top.target.id}`));
    }, { rootMargin: "-20% 0px -65% 0px", threshold: [0.1, 0.4] });
    secs.forEach((s) => io.observe(s));
  }

  /* Render Now Box */
  function renderNow() {
    const box = $("#now-box");
    if (!box || !state.data) return;
    box.innerHTML = state.data.now.map((r) => `
      <div class="now-row">
        <span class="now-key">${esc(r.key)}</span>
        <span class="now-val">${r.href ? `<a href="${esc(r.href)}" target="_blank" rel="noopener noreferrer">${esc(r.value)} ↗</a>` : esc(r.value)}</span>
      </div>`).join("");
  }

  /* Filters & Projects */
  function renderFilters() {
    const row = $("#proj-filters");
    if (!row || !state.data) return;
    const cats = ["All", ...new Set(state.data.projects.map((p) => p.category))];
    row.innerHTML = cats.map((c) => {
      const count = c === "All" ? state.data.projects.length : state.data.projects.filter((p) => p.category === c).length;
      return `<button type="button" class="chip ${state.filter === c ? "active" : ""}" role="tab" aria-selected="${state.filter === c}" data-cat="${esc(c)}">${esc(c)} (${count})</button>`;
    }).join("");
    $$(".chip", row).forEach((b) => b.addEventListener("click", () => {
      state.filter = b.dataset.cat;
      renderFilters();
      renderProjects();
    }));
  }

  function renderProjects() {
    const stack = $("#projects-stack");
    if (!stack || !state.data) return;
    const items = state.filter === "All"
      ? state.data.projects
      : state.data.projects.filter((p) => p.category === state.filter);

    stack.innerHTML = items.map((p) => {
      const fileLinks = [
        p.links.notebook ? `<a href="${esc(p.links.notebook)}" target="_blank" rel="noopener noreferrer" class="text-link">notebook ↗</a>` : "",
        p.links.train ? `<a href="${esc(p.links.train)}" target="_blank" rel="noopener noreferrer" class="text-link">train.py ↗</a>` : "",
        p.links.app ? `<a href="${esc(p.links.app)}" target="_blank" rel="noopener noreferrer" class="text-link">app.py ↗</a>` : "",
        p.links.results ? `<a href="${esc(p.links.results)}" target="_blank" rel="noopener noreferrer" class="text-link">results.json ↗</a>` : "",
        p.links.demo ? `<a href="${esc(p.links.demo)}" target="_blank" rel="noopener noreferrer" class="text-link">Live demo ↗</a>` : ""
      ].filter(Boolean).join("");

      return `
      <article class="proj-card" id="proj-${esc(p.id)}">
        <div class="proj-bar">
          <div class="proj-bar-left">
            <a href="${esc(p.links.github)}" target="_blank" rel="noopener noreferrer" class="proj-repo-link">${esc(p.repo)}</a>
            <span>· ${esc(p.branch)}@${esc(p.commitSha)}</span>
            <span>· ${esc(p.updated)}</span>
          </div>
          <span class="status-tag ${p.statusType === "shipped" ? "shipped" : "wip"}">${esc(p.status)}</span>
        </div>

        <div class="proj-body">
          <div class="proj-top-grid">
            <div>
              <h3 class="proj-title">${esc(p.title)}</h3>
              <p class="proj-summary">${esc(p.summary)}</p>
              <div class="proj-learned"><strong>Takeaway:</strong> ${esc(p.learned)}</div>
              <div class="proj-stats">
                ${p.quickStats.map((s) => `
                  <div class="stat-box">
                    <div class="stat-val">${esc(s.value)}</div>
                    <div class="stat-lbl">${esc(s.label)}</div>
                  </div>`).join("")}
              </div>
              <div class="stack-row">
                ${p.stack.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
              </div>
            </div>

            <div>
              <div class="proj-plot" data-open-proj="${esc(p.id)}" role="button" tabindex="0" aria-label="View all charts and table for ${esc(p.title)}">
                <img src="${esc(p.coverImage)}" alt="${esc(p.coverAlt)}" loading="lazy" />
                <div class="proj-plot-cap">
                  <span>${esc(p.coverPath)}</span>
                  <span>${p.gallery.length} visual${p.gallery.length > 1 ? "s" : ""} →</span>
                </div>
              </div>
            </div>
          </div>

          <div class="proj-links">
            <button type="button" class="btn btn-primary btn-sm" data-open-proj="${esc(p.id)}">Charts, metrics &amp; code</button>
            <a href="${esc(p.links.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">GitHub repo ↗</a>
            ${fileLinks}
          </div>
        </div>
      </article>`;
    }).join("");

    $$("[data-open-proj]", stack).forEach((el) => {
      el.addEventListener("click", () => openProjModal(el.dataset.openProj));
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openProjModal(el.dataset.openProj);
        }
      });
    });
  }

  /* Repos */
  function renderRepos() {
    const el = $("#repo-list");
    if (!el || !state.data) return;
    el.innerHTML = state.data.repos.map((r) => `
      <div class="repo-item">
        <div class="repo-item-main">
          <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" class="repo-item-name">${esc(r.name)}</a>
          <div class="repo-item-msg">${esc(r.msg)}</div>
        </div>
        <div class="repo-item-meta">
          <span><span class="lang-dot" style="background:${esc(r.langColor)};"></span>${esc(r.lang)}</span>
          <span>${esc(r.pushed)}</span>
          ${r.live ? `<a href="${esc(r.live)}" target="_blank" rel="noopener noreferrer" style="color:var(--blue); font-weight:600;">Live ↗</a>` : ""}
          <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--blue); font-weight:600;">Code ↗</a>
        </div>
      </div>`).join("");
  }

  /* Skills */
  function renderSkills() {
    const el = $("#skills-3");
    if (!el || !state.data) return;
    el.innerHTML = state.data.skillBuckets.map((b) => `
      <div class="skill-col">
        <h3>${esc(b.title)}</h3>
        <div class="skill-tags">
          ${b.items.map((item) => `<span class="skill-pill">${esc(item)}</span>`).join("")}
        </div>
      </div>`).join("");
  }

  /* Notes */
  function renderNotes() {
    const el = $("#notes-list");
    if (!el || !state.data) return;
    el.innerHTML = state.data.notes.map((n) => `
      <button type="button" class="note-row" data-open-note="${esc(n.id)}">
        <span class="note-date">${esc(n.date)}</span>
        <span class="note-row-title">${esc(n.title)}</span>
        <span class="note-row-meta">${esc(n.tag)} · ${esc(n.readTime)}</span>
      </button>`).join("");
    $$("[data-open-note]", el).forEach((b) => b.addEventListener("click", () => openNoteModal(b.dataset.openNote)));
  }

  /* Resume */
  function renderResume() {
    const area = $("#resume-print-area");
    if (!area || !state.data) return;
    const p = state.data.profile;
    area.innerHTML = `
      <h2>${esc(p.name)}</h2>
      <p style="margin:2px 0; color:#424a53;">${esc(p.degree)} · ${esc(p.college)} (${esc(p.graduation)})</p>
      <p style="margin:2px 0 8px; color:#424a53;">${esc(p.email)} · <a href="${esc(p.github)}" style="color:#0969da; text-decoration:underline;">github.com/Krish-W4U</a> · krishbuildsw4u.vercel.app</p>

      <h3>Projects</h3>
      ${state.data.projects.map((proj) => `
        <div style="margin-bottom:11px;">
          <div style="display:flex; justify-content:space-between; font-weight:600;">
            <span>${esc(proj.title)}</span>
            <span style="font-weight:400; color:#656d76;">${esc(proj.updated)}</span>
          </div>
          <p style="margin:3px 0; color:#424a53;">${esc(proj.summary)}</p>
          <p style="margin:0; font-size:11.5px; color:#656d76;"><strong>Repo:</strong> github.com/${esc(proj.repo)} · <strong>Stack:</strong> ${esc(proj.stack.join(", "))}</p>
        </div>`).join("")}

      <h3>Skills</h3>
      ${state.data.skillBuckets.map((b) => `<p style="margin:4px 0;"><strong>${esc(b.title)}:</strong> ${esc(b.items.join(", "))}</p>`).join("")}

      <h3>Education</h3>
      <p style="margin:4px 0;"><strong>${esc(p.college)}</strong> — ${esc(p.degree)} (${esc(p.graduation)})</p>
    `;
  }

  /* Playground */
  function renderChurn() {
    const { contract, tenure, charges, net } = state.churn;
    const cMap = {
      mtm: { lbl: "42.7% avg churn", logit: 0.59 },
      "1yr": { lbl: "11.3% avg churn", logit: -0.35 },
      "2yr": { lbl: "2.8% avg churn", logit: -1.15 }
    };
    const nMap = {
      fiber: { lbl: "Fiber optic", logit: 0.64 },
      dsl: { lbl: "DSL", logit: -0.58 },
      none: { lbl: "No internet", logit: -0.95 }
    };

    const z = -0.85 + cMap[contract].logit + nMap[net].logit - 1.18 * ((tenure - 32) / 24) + 0.24 * ((charges - 64.8) / 30);
    const pct = Math.round(Math.min(0.95, Math.max(0.03, 1 / (1 + Math.exp(-z)))) * 100);

    $("#c-contract-lbl").textContent = cMap[contract].lbl;
    $("#c-tenure-lbl").textContent = `${tenure} month${tenure === 1 ? "" : "s"}`;
    $("#c-charges-lbl").textContent = `$${charges} / mo`;
    $("#c-net-lbl").textContent = nMap[net].lbl;
    $("#c-pct").textContent = `${pct}%`;

    const pill = $("#c-pill");
    const meter = $("#c-meter");
    if (pct >= 55) {
      pill.className = "pill bad"; pill.textContent = "High risk"; meter.style.background = "var(--red)";
    } else if (pct >= 28) {
      pill.className = "pill warn"; pill.textContent = "Medium risk"; meter.style.background = "var(--amber)";
    } else {
      pill.className = "pill good"; pill.textContent = "Low risk"; meter.style.background = "var(--green)";
    }
    meter.style.width = `${pct}%`;

    const notes = [];
    if (contract === "mtm") notes.push("Month-to-month plans churn at 42.7% in the IBM Telco dataset.");
    else if (contract === "1yr") notes.push("One-year plans drop historical churn down to 11.3%.");
    else notes.push("Two-year plans drop historical churn down to 2.8%.");
    if (tenure <= 12) notes.push("First-year customers are much more likely to leave.");
    else if (tenure >= 36) notes.push("Long tenure is the strongest retention feature in the model.");
    if (net === "fiber") notes.push("Fiber optic customers churn noticeably more often here.");
    else if (net === "dsl") notes.push("DSL customers show better retention than fiber optic.");
    else notes.push("Phone-only plans (no internet) historically churn less.");

    $("#c-notes").innerHTML = notes.map((l) => `<li>${esc(l)}</li>`).join("");
  }

  function renderEv() {
    const cfg = EV_METRICS[state.evMetric];
    $("#ev-lbl").textContent = cfg.label;
    $("#ev-delta").textContent = cfg.delta;
    $("#ev-bars").innerHTML = cfg.rows.map((r) => `
      <div class="bar-row">
        <div class="bar-meta">
          <span>${esc(r.name)}</span>
          <span style="font-family:var(--font-mono); font-weight:600;">${esc(r.text)}</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill ${r.best ? "best" : ""}" style="width:${Math.max(6, (r.val / cfg.max) * 100).toFixed(1)}%;"></div>
        </div>
      </div>`).join("");
  }

  function initPlayground() {
    const tC = $("#pg-tab-churn");
    const tE = $("#pg-tab-ev");
    const pC = $("#pg-panel-churn");
    const pE = $("#pg-panel-ev");

    tC?.addEventListener("click", () => {
      tC.classList.add("active"); tE.classList.remove("active");
      tC.setAttribute("aria-selected", "true"); tE.setAttribute("aria-selected", "false");
      pC.classList.remove("hidden"); pE.classList.add("hidden");
    });
    tE?.addEventListener("click", () => {
      tE.classList.add("active"); tC.classList.remove("active");
      tE.setAttribute("aria-selected", "true"); tC.setAttribute("aria-selected", "false");
      pE.classList.remove("hidden"); pC.classList.add("hidden");
    });

    $$("[data-contract]").forEach((b) => b.addEventListener("click", () => {
      state.churn.contract = b.dataset.contract;
      $$("[data-contract]").forEach((x) => x.classList.toggle("active", x === b));
      renderChurn();
    }));
    $$("[data-net]").forEach((b) => b.addEventListener("click", () => {
      state.churn.net = b.dataset.net;
      $$("[data-net]").forEach((x) => x.classList.toggle("active", x === b));
      renderChurn();
    }));
    $("#c-tenure")?.addEventListener("input", (e) => { state.churn.tenure = Number(e.target.value); renderChurn(); });
    $("#c-charges")?.addEventListener("input", (e) => { state.churn.charges = Number(e.target.value); renderChurn(); });
    $$("[data-ev]").forEach((b) => b.addEventListener("click", () => {
      state.evMetric = b.dataset.ev;
      $$("[data-ev]").forEach((x) => x.classList.toggle("active", x === b));
      renderEv();
    }));

    renderChurn();
    renderEv();
  }

  /* Modals */
  function openModal(id) { $(id)?.classList.remove("hidden"); document.body.style.overflow = "hidden"; }
  function closeModal(id) { $(id)?.classList.add("hidden"); document.body.style.overflow = ""; }

  function openProjModal(id) {
    const p = state.data.projects.find((x) => x.id === id);
    if (!p) return;
    $("#pm-title").textContent = p.title;
    const first = p.gallery[0];

    const body = $("#pm-body");
    body.innerHTML = `
      <div class="gallery-box">
        <img id="pm-img" src="${esc(first.src)}" alt="${esc(first.caption)}" />
        <p id="pm-cap" class="gallery-cap">${esc(first.caption)}</p>
        ${p.gallery.length > 1 ? `<div class="gallery-btns">${p.gallery.map((g, i) => `<button type="button" class="${i === 0 ? "active" : ""}" data-gi="${i}">${esc(g.path)}</button>`).join("")}</div>` : ""}
      </div>

      <div class="table-scroll">
        <table class="metrics">
          <thead><tr>${p.table.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>
          <tbody>
            ${p.table.rows.map((row, ri) => `<tr class="${ri === p.table.highlightRow ? "hl" : ""}">${row.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}
          </tbody>
        </table>
      </div>
      <p style="margin:-10px 0 0; font-size:12px; color:var(--ink-muted);">${esc(p.table.caption)} · ${esc(p.dataset)}<br />${esc(p.citation)}</p>

      <div class="code-box">
        <div class="code-head">
          <span>${esc(p.filename)}</span>
          <button type="button" id="pm-copy" class="btn btn-sm" style="height:24px; background:#30363d; color:#e6edf3; border-color:#484f58;">Copy</button>
        </div>
        <pre><code>${esc(p.code)}</code></pre>
      </div>
    `;

    $$("[data-gi]", body).forEach((btn) => btn.addEventListener("click", () => {
      const item = p.gallery[Number(btn.dataset.gi)];
      $("#pm-img").src = item.src;
      $("#pm-img").alt = item.caption;
      $("#pm-cap").textContent = item.caption;
      $$("[data-gi]", body).forEach((x) => x.classList.toggle("active", x === btn));
    }));
    $("#pm-copy")?.addEventListener("click", () => copy(p.code, "Snippet copied"));

    $("#pm-foot").innerHTML = `
      <span style="font-family:var(--font-mono); font-size:11.5px; color:var(--ink-muted);">${esc(p.repo)} (${esc(p.commitSha)})</span>
      <div style="display:flex; flex-wrap:wrap; gap:8px;">
        ${p.links.notebook ? `<a href="${esc(p.links.notebook)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">Notebook ↗</a>` : ""}
        ${p.links.demo ? `<a href="${esc(p.links.demo)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">Live Demo ↗</a>` : ""}
        <a href="${esc(p.links.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">View Repo ↗</a>
      </div>
    `;
    openModal("#proj-modal");
  }

  function openNoteModal(id) {
    const n = state.data.notes.find((x) => x.id === id);
    if (!n) return;
    $("#nm-title").textContent = n.title;
    $("#nm-body").innerHTML = `
      <div style="display:flex; flex-direction:column; gap:12px; font-size:14.5px; color:var(--ink-2); line-height:1.68;">
        ${n.body.map((p) => `<p style="margin:0;">${esc(p)}</p>`).join("")}
      </div>
      <div class="formula">${esc(n.formula)}</div>
      <div class="code-box">
        <div class="code-head">
          <span>example.py</span>
          <button type="button" id="nm-copy" class="btn btn-sm" style="height:24px; background:#30363d; color:#e6edf3; border-color:#484f58;">Copy</button>
        </div>
        <pre><code>${esc(n.code)}</code></pre>
      </div>
    `;
    $("#nm-copy")?.addEventListener("click", () => copy(n.code, "Code copied"));
    openModal("#note-modal");
  }

  function initModals() {
    $("#pm-close")?.addEventListener("click", () => closeModal("#proj-modal"));
    $("#nm-close")?.addEventListener("click", () => closeModal("#note-modal"));
    $("#rm-close")?.addEventListener("click", () => closeModal("#resume-modal"));
    $("#resume-btn")?.addEventListener("click", () => openModal("#resume-modal"));
    $("#print-btn")?.addEventListener("click", () => window.print());
    ["#proj-modal", "#note-modal", "#resume-modal"].forEach((id) => {
      $(id)?.addEventListener("click", (e) => { if (e.target === $(id)) closeModal(id); });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { closeModal("#proj-modal"); closeModal("#note-modal"); closeModal("#resume-modal"); }
    });
  }

  function initContact() {
    const email = state.data?.profile?.email || "karmurwar06@gmail.com";
    $("#copy-email-top")?.addEventListener("click", () => copy(email, `Copied ${email}`));
    $("#copy-email-bot")?.addEventListener("click", () => copy(email, `Copied ${email}`));
    $("#contact-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("#m-name").value.trim();
      const from = $("#m-email").value.trim();
      const body = $("#m-body").value.trim();
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(`Hi Krish — ${name}`)}&body=${encodeURIComponent(`${body}\n\n— ${name} (${from})`)}`;
      toast("Opening email draft…");
    });
  }

  async function boot() {
    initTheme();
    initMenu();
    initModals();
    initPlayground();

    try {
      const res = await fetch("./data/portfolio.json", { cache: "no-store" });
      if (res.ok) state.data = await res.json();
    } catch (e) {
      console.warn("Failed to load portfolio.json", e);
    }

    renderNow();
    renderFilters();
    renderProjects();
    renderRepos();
    renderSkills();
    renderNotes();
    renderResume();
    initContact();
    initSpy();
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
