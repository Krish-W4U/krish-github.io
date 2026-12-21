/* ==========================================================================
   krishbuild — Portfolio App Logic
   Data-driven from ./data/portfolio.json (with inline fallback for file://)
   ========================================================================== */

(function () {
  "use strict";

  const FALLBACK_DATA = {
    profile: {
      name: "Krish Armurwar",
      college: "MIT Arts, Commerce and Science College",
      degree: "B.Tech in Data Science & Engineering",
      graduation: "2023 – 2027 (Expected)",
      email: "karmurwar06@gmail.com",
      github: "https://github.com/Krish-W4U"
    },
    stats: [],
    projects: [],
    repos: [],
    skills: [],
    journey: [],
    notes: []
  };

  const EV_BENCHMARK = {
    mape: {
      label: "MAPE (%)",
      unit: "%",
      delta: "−49.8%",
      max: 11.5,
      rows: [
        { name: "Baseline (Same Hour Last Week)", val: 10.45, display: "10.45%" },
        { name: "Linear Regression", val: 6.51, display: "6.51%" },
        { name: "LightGBM (1-hour ahead)", val: 5.25, display: "5.25%", best: true }
      ]
    },
    wape: {
      label: "WAPE (%)",
      unit: "%",
      delta: "−54.4%",
      max: 11.5,
      rows: [
        { name: "Baseline (Same Hour Last Week)", val: 10.26, display: "10.26%" },
        { name: "Linear Regression", val: 5.79, display: "5.79%" },
        { name: "LightGBM (1-hour ahead)", val: 4.68, display: "4.68%", best: true }
      ]
    },
    mae: {
      label: "MAE (kWh)",
      unit: " kWh",
      delta: "−54.4%",
      max: 7600,
      rows: [
        { name: "Baseline (Same Hour Last Week)", val: 6944.7, display: "6,944.7 kWh" },
        { name: "Linear Regression", val: 3919.8, display: "3,919.8 kWh" },
        { name: "LightGBM (1-hour ahead)", val: 3169.3, display: "3,169.3 kWh", best: true }
      ]
    },
    rmse: {
      label: "RMSE (kWh)",
      unit: " kWh",
      delta: "−57.8%",
      max: 10800,
      rows: [
        { name: "Baseline (Same Hour Last Week)", val: 9953.2, display: "9,953.2 kWh" },
        { name: "Linear Regression", val: 5135.5, display: "5,135.5 kWh" },
        { name: "LightGBM (1-hour ahead)", val: 4196.5, display: "4,196.5 kWh", best: true }
      ]
    }
  };

  let state = {
    data: FALLBACK_DATA,
    activeCategory: "All",
    evMetric: "mape",
    churn: {
      contract: "mtm",
      tenure: 8,
      charges: 85,
      internet: "fiber"
    }
  };

  /* Helpers */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const container = $("#toast-container");
    if (!container) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      el.style.transition = "all 200ms ease";
      setTimeout(() => el.remove(), 220);
    }, 2200);
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label || "Copied to clipboard");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        showToast(label || "Copied to clipboard");
      } catch {
        showToast("Copy failed — select manually");
      }
      ta.remove();
    }
  }

  /* Theme */
  function syncThemeIcons() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const moon = $("#icon-moon");
    const sun = $("#icon-sun");
    if (moon && sun) {
      moon.style.display = isDark ? "none" : "block";
      sun.style.display = isDark ? "block" : "none";
    }
  }

  function initTheme() {
    syncThemeIcons();
    const btn = $("#theme-toggle-btn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      if (isDark) {
        document.documentElement.removeAttribute("data-theme");
        localStorage.setItem("krishbuild_theme", "light");
      } else {
        document.documentElement.setAttribute("data-theme", "dark");
        localStorage.setItem("krishbuild_theme", "dark");
      }
      syncThemeIcons();
    });
  }

  /* Mobile Nav */
  function initMobileNav() {
    const btn = $("#mobile-menu-btn");
    const drawer = $("#mobile-nav");
    if (!btn || !drawer) return;

    btn.addEventListener("click", () => {
      const open = drawer.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
    });

    $$(".mobile-nav-link", drawer).forEach((link) => {
      link.addEventListener("click", () => {
        drawer.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* Active Scroll Nav Highlight */
  function initScrollSpy() {
    const sections = $$("main section[id]");
    const links = $$(".nav-primary .nav-link");
    if (!sections.length || !links.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const id = visible.target.id;
        links.forEach((a) => {
          a.classList.toggle("active", a.getAttribute("href") === `#${id}`);
        });
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: [0.1, 0.3, 0.6] }
    );
    sections.forEach((s) => io.observe(s));
  }

  /* Render Hero Stats */
  function renderStats() {
    const grid = $("#hero-stats-grid");
    if (!grid) return;
    grid.innerHTML = state.data.stats
      .map(
        (s) => `
      <div class="ledger-stat">
        <div class="ledger-value">${esc(s.value)}</div>
        <div class="ledger-label">${esc(s.label)}</div>
        <div class="ledger-detail">${esc(s.detail)}</div>
      </div>`
      )
      .join("");
  }

  /* Render Filters & Projects */
  function renderFilters() {
    const bar = $("#project-filters");
    if (!bar) return;
    const cats = ["All", ...new Set(state.data.projects.map((p) => p.category))];
    bar.innerHTML = cats
      .map(
        (c) => `
      <button type="button" class="filter-tab ${state.activeCategory === c ? "active" : ""}" role="tab" aria-selected="${state.activeCategory === c}" data-cat="${esc(c)}">
        ${esc(c)}
      </button>`
      )
      .join("");

    $$(".filter-tab", bar).forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeCategory = btn.dataset.cat;
        renderFilters();
        renderProjects();
      });
    });
  }

  function renderProjects() {
    const list = $("#projects-list");
    if (!list) return;
    const filtered =
      state.activeCategory === "All"
        ? state.data.projects
        : state.data.projects.filter((p) => p.category === state.activeCategory);

    list.innerHTML = filtered
      .map((p, idx) => {
        const reverse = idx % 2 === 1 ? "reverse" : "";
        const m1 = p.secondaryMetrics?.[0] || { label: "", value: "" };
        const m2 = p.secondaryMetrics?.[1] || { label: "", value: "" };
        const extraLink = p.links.demo
          ? `<a href="${esc(p.links.demo)}" target="_blank" rel="noopener noreferrer" class="btn-text">Live Showcase ↗</a>`
          : p.links.notebook
          ? `<a href="${esc(p.links.notebook)}" target="_blank" rel="noopener noreferrer" class="btn-text">Notebook ↗</a>`
          : "";

        return `
        <article class="project-feature ${reverse}" id="project-${esc(p.id)}">
          <div class="project-media" data-open-project="${esc(p.id)}" role="button" tabindex="0" aria-label="Open full case study for ${esc(p.title)}">
            <img src="${esc(p.coverImage)}" alt="${esc(p.coverAlt)}" loading="lazy" />
            <div class="project-media-caption">
              <span>${esc(p.repoName)} · ${esc(p.gallery.length)} visual${p.gallery.length > 1 ? "s" : ""}</span>
              <span>Inspect case study →</span>
            </div>
          </div>

          <div class="project-body">
            <div class="project-meta-line">
              <span class="project-num">${esc(p.number)}</span>
              <span class="project-sep">/</span>
              <span>${esc(p.category)}</span>
              <span class="project-sep">·</span>
              <span>${esc(p.year)}</span>
              <span class="project-sep">·</span>
              <span>${esc(p.status)}</span>
            </div>

            <h3 class="project-title">${esc(p.title)}</h3>
            <p class="project-summary">${esc(p.summary)}</p>

            <div class="project-metrics-strip">
              <div>
                <div class="metric-pair-val highlight">${esc(p.heroMetric)}</div>
                <div class="metric-pair-lbl">${esc(p.heroMetricLabel)}</div>
              </div>
              <div>
                <div class="metric-pair-val">${esc(m1.value)}</div>
                <div class="metric-pair-lbl">${esc(m1.label)}</div>
              </div>
              <div>
                <div class="metric-pair-val">${esc(m2.value)}</div>
                <div class="metric-pair-lbl">${esc(m2.label)}</div>
              </div>
            </div>

            <div class="tag-row">
              ${p.stack.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
            </div>

            <div class="project-actions">
              <button type="button" class="btn btn-primary btn-sm" data-open-project="${esc(p.id)}">
                Read Case Study
              </button>
              <a href="${esc(p.links.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
                GitHub Repo ↗
              </a>
              ${extraLink}
            </div>
          </div>
        </article>`;
      })
      .join("");

    $$("[data-open-project]", list).forEach((el) => {
      el.addEventListener("click", () => openProjectModal(el.dataset.openProject));
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openProjectModal(el.dataset.openProject);
        }
      });
    });
  }

  /* Render Repos Index */
  function renderRepos() {
    const el = $("#repos-table");
    if (!el) return;
    el.innerHTML = state.data.repos
      .map(
        (r) => `
      <div class="repo-row">
        <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" class="repo-name">${esc(r.name)}</a>
        <div class="repo-desc">${esc(r.desc)}</div>
        <div class="repo-lang">${esc(r.lang)}</div>
        <div class="repo-links">
          ${r.live ? `<a href="${esc(r.live)}" target="_blank" rel="noopener noreferrer">Live ↗</a>` : ""}
          <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Code ↗</a>
        </div>
      </div>`
      )
      .join("");
  }

  /* Render Skills */
  function renderSkills() {
    const grid = $("#skills-grid");
    if (!grid) return;
    grid.innerHTML = state.data.skills
      .map(
        (g) => `
      <div class="skill-group">
        <h3 class="skill-group-title">${esc(g.group)}</h3>
        <div class="skill-list">
          ${g.items
            .map(
              (item) => `
            <div class="skill-row">
              <span class="skill-name">${esc(item.name)}</span>
              <span class="skill-note">${esc(item.note)}</span>
            </div>`
            )
            .join("")}
        </div>
      </div>`
      )
      .join("");
  }

  /* Render Journey */
  function renderJourney() {
    const el = $("#journey-timeline");
    if (!el) return;
    el.innerHTML = state.data.journey
      .map(
        (j) => `
      <div class="timeline-item">
        <div class="timeline-meta">
          <span>${esc(j.period)}</span>
          <span class="timeline-tag">${esc(j.tag)}</span>
        </div>
        <h3 class="timeline-role">${esc(j.role)}</h3>
        <div class="timeline-org">${esc(j.org)}</div>
        <p class="timeline-summary">${esc(j.summary)}</p>
      </div>`
      )
      .join("");
  }

  /* Render Notes */
  function renderNotes() {
    const grid = $("#notes-grid");
    if (!grid) return;
    grid.innerHTML = state.data.notes
      .map(
        (n) => `
      <button type="button" class="note-card" data-open-note="${esc(n.id)}">
        <div>
          <div class="note-meta">
            <span class="note-tag">${esc(n.tag)}</span>
            <span>${esc(n.date)} · ${esc(n.readTime)}</span>
          </div>
          <h3 class="note-title">${esc(n.title)}</h3>
          <p class="note-excerpt">${esc(n.excerpt)}</p>
        </div>
        <span class="btn-text">Read note →</span>
      </button>`
      )
      .join("");

    $$("[data-open-note]", grid).forEach((btn) => {
      btn.addEventListener("click", () => openNoteModal(btn.dataset.openNote));
    });
  }

  /* Render Resume */
  function renderResume() {
    const area = $("#resume-print-area");
    if (!area) return;
    const p = state.data.profile;
    area.innerHTML = `
      <h2>${esc(p.name)}</h2>
      <p class="resume-sub">${esc(p.degree)} · ${esc(p.college)} (${esc(p.graduation)})</p>
      <p class="resume-sub">${esc(p.email)} · <a href="${esc(p.github)}" style="color:#0b6e4f; text-decoration:underline;">github.com/Krish-W4U</a> · krishbuild.vercel.app</p>

      <h3>Selected Machine Learning Projects</h3>
      ${state.data.projects
        .map(
          (proj) => `
        <div class="resume-entry">
          <div class="resume-entry-head">
            <span>${esc(proj.title)} — ${esc(proj.heroMetric)} ${esc(proj.heroMetricLabel)}</span>
            <span style="font-weight:500; color:#475569;">${esc(proj.year)}</span>
          </div>
          <p>${esc(proj.summary)}</p>
          <p style="font-size:12px; color:#475569;"><strong>Stack:</strong> ${esc(proj.stack.join(", "))} · <strong>Repo:</strong> github.com/Krish-W4U/${esc(proj.repoName)}</p>
        </div>`
        )
        .join("")}

      <h3>Technical Skills</h3>
      ${state.data.skills
        .map(
          (g) => `<p style="margin:4px 0;"><strong>${esc(g.group)}:</strong> ${esc(g.items.map((i) => i.name).join(", "))}</p>`
        )
        .join("")}

      <h3>Education</h3>
      <div class="resume-entry">
        <div class="resume-entry-head">
          <span>${esc(p.college)}</span>
          <span style="font-weight:500; color:#475569;">${esc(p.graduation)}</span>
        </div>
        <p>${esc(p.degree)} — Focus on machine learning, probability, statistics, linear algebra, and database systems.</p>
      </div>
    `;
  }

  /* Interactive ML Lab */
  function renderEvLab() {
    const cfg = EV_BENCHMARK[state.evMetric];
    const lbl = $("#ev-metric-active-lbl");
    const delta = $("#ev-hero-delta");
    const bars = $("#ev-bars");
    const summary = $("#ev-summary-grid");

    if (lbl) lbl.textContent = cfg.label;
    if (delta) delta.textContent = cfg.delta;

    if (bars) {
      bars.innerHTML = cfg.rows
        .map((r) => {
          const pct = Math.max(8, (r.val / cfg.max) * 100);
          return `
          <div class="ev-bar-item">
            <div class="ev-bar-meta">
              <span class="ev-bar-name">${esc(r.name)}</span>
              <span class="ev-bar-val">${esc(r.display)}</span>
            </div>
            <div class="ev-bar-track">
              <div class="ev-bar-fill ${r.best ? "best" : ""}" style="width:${pct.toFixed(1)}%;"></div>
            </div>
          </div>`;
        })
        .join("");
    }

    if (summary) {
      summary.innerHTML = `
        <div class="ev-summary-cell">
          <div class="metric-pair-lbl">Train window</div>
          <div style="font-family:var(--font-mono); font-weight:600; font-size:13.5px; margin-top:4px;">Sep 2022 – Jan 2023</div>
        </div>
        <div class="ev-summary-cell">
          <div class="metric-pair-lbl">Unseen test month</div>
          <div style="font-family:var(--font-mono); font-weight:600; font-size:13.5px; margin-top:4px;">Feb 2023 (672 hrs)</div>
        </div>
        <div class="ev-summary-cell">
          <div class="metric-pair-lbl">Coverage</div>
          <div style="font-family:var(--font-mono); font-weight:600; font-size:13.5px; margin-top:4px;">275 zones · 1,362 stations</div>
        </div>
        <div class="ev-summary-cell">
          <div class="metric-pair-lbl">p10–p90 interval hit rate</div>
          <div style="font-family:var(--font-mono); font-weight:600; font-size:13.5px; margin-top:4px;">62.6% (raw LightGBM)</div>
        </div>
      `;
    }
  }

  function renderChurnLab() {
    const { contract, tenure, charges, internet } = state.churn;

    // Historical contract churn rate anchors from IBM Telco dataset (results.json)
    const contractRates = {
      mtm: { base: 0.427, label: "42.7% historical rate", logit: 0.59 },
      "1yr": { base: 0.113, label: "11.3% historical rate", logit: -0.35 },
      "2yr": { base: 0.028, label: "2.8% historical rate", logit: -1.15 }
    };
    const internetAdj = {
      fiber: { logit: 0.64, label: "Fiber optic" },
      dsl: { logit: -0.58, label: "DSL" },
      none: { logit: -0.95, label: "No internet" }
    };

    const tenureZ = (tenure - 32) / 24;
    const chargeZ = (charges - 64.8) / 30;
    const z =
      -0.85 +
      contractRates[contract].logit +
      internetAdj[internet].logit -
      1.18 * tenureZ +
      0.24 * chargeZ;
    const prob = Math.min(0.95, Math.max(0.03, 1 / (1 + Math.exp(-z))));
    const pct = Math.round(prob * 100);

    const rateEl = $("#churn-contract-rate");
    const tenureEl = $("#churn-tenure-val");
    const chargesEl = $("#churn-charges-val");
    const netEl = $("#churn-internet-val");
    const numEl = $("#churn-score-num");
    const badgeEl = $("#churn-risk-badge");
    const fillEl = $("#churn-meter-fill");
    const factorsEl = $("#churn-factors-list");

    if (rateEl) rateEl.textContent = contractRates[contract].label;
    if (tenureEl) tenureEl.textContent = `${tenure} month${tenure === 1 ? "" : "s"}`;
    if (chargesEl) chargesEl.textContent = `$${charges} / mo`;
    if (netEl) netEl.textContent = internetAdj[internet].label;
    if (numEl) numEl.textContent = `${pct}%`;

    let tier = "low";
    let tierText = "Lower Risk";
    let barColor = "var(--accent)";
    if (pct >= 55) {
      tier = "high";
      tierText = "High Risk";
      barColor = "var(--danger)";
    } else if (pct >= 28) {
      tier = "med";
      tierText = "Moderate Risk";
      barColor = "var(--amber)";
    }

    if (badgeEl) {
      badgeEl.className = `readout-badge ${tier}`;
      badgeEl.textContent = tierText;
    }
    if (fillEl) {
      fillEl.style.width = `${pct}%`;
      fillEl.style.backgroundColor = barColor;
    }

    if (factorsEl) {
      const notes = [];
      if (contract === "mtm") notes.push("Month-to-month contracts show a 42.7% churn rate (15× higher than 2-year plans).");
      else if (contract === "1yr") notes.push("One-year commitment lowers historical churn down to 11.3%.");
      else notes.push("Two-year contracts retain strongly — just 2.8% historical churn.");

      if (tenure <= 12) notes.push("Early-tenure accounts (≤12 months) carry the highest cancellation risk.");
      else if (tenure >= 36) notes.push("Long tenure (36+ months) is the strongest retention signal in the model.");

      if (internet === "fiber") notes.push("Fiber optic service correlates with higher churn risk in the Telco cohort.");
      else if (internet === "dsl") notes.push("DSL subscribers show notably stronger retention than fiber optic.");
      else notes.push("Basic phone-only plans (no internet) historically churn far less.");

      factorsEl.innerHTML = notes.map((line) => `<li>${esc(line)}</li>`).join("");
    }
  }

  function initLab() {
    const tabEv = $("#lab-tab-ev");
    const tabChurn = $("#lab-tab-churn");
    const panelEv = $("#lab-panel-ev");
    const panelChurn = $("#lab-panel-churn");

    if (tabEv && tabChurn && panelEv && panelChurn) {
      tabEv.addEventListener("click", () => {
        tabEv.classList.add("active");
        tabChurn.classList.remove("active");
        tabEv.setAttribute("aria-selected", "true");
        tabChurn.setAttribute("aria-selected", "false");
        panelEv.classList.remove("hidden");
        panelChurn.classList.add("hidden");
      });

      tabChurn.addEventListener("click", () => {
        tabChurn.classList.add("active");
        tabEv.classList.remove("active");
        tabChurn.setAttribute("aria-selected", "true");
        tabEv.setAttribute("aria-selected", "false");
        panelChurn.classList.remove("hidden");
        panelEv.classList.add("hidden");
      });
    }

    $$("[data-ev-metric]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.evMetric = btn.dataset.evMetric;
        $$("[data-ev-metric]").forEach((b) => b.classList.toggle("active", b === btn));
        renderEvLab();
      });
    });

    $$("[data-contract]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.churn.contract = btn.dataset.contract;
        $$("[data-contract]").forEach((b) => b.classList.toggle("active", b === btn));
        renderChurnLab();
      });
    });

    $$("[data-internet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.churn.internet = btn.dataset.internet;
        $$("[data-internet]").forEach((b) => b.classList.toggle("active", b === btn));
        renderChurnLab();
      });
    });

    const tenureSlider = $("#churn-tenure");
    if (tenureSlider) {
      tenureSlider.addEventListener("input", () => {
        state.churn.tenure = Number(tenureSlider.value);
        renderChurnLab();
      });
    }

    const chargeSlider = $("#churn-charges");
    if (chargeSlider) {
      chargeSlider.addEventListener("input", () => {
        state.churn.charges = Number(chargeSlider.value);
        renderChurnLab();
      });
    }

    renderEvLab();
    renderChurnLab();
  }

  /* Modals */
  function openModal(id) {
    const el = $(id);
    if (!el) return;
    el.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeModal(id) {
    const el = $(id);
    if (!el) return;
    el.classList.add("hidden");
    document.body.style.overflow = "";
  }

  function openProjectModal(projectId) {
    const p = state.data.projects.find((x) => x.id === projectId);
    if (!p) return;

    $("#pm-kicker").textContent = `${p.number} · ${p.category} · ${p.year}`;
    $("#pm-title").textContent = p.title;

    const firstImg = p.gallery[0];
    const thumbBtns = p.gallery.length > 1
      ? `<div class="gallery-thumbs">
          ${p.gallery
            .map(
              (g, i) => `
            <button type="button" class="gallery-thumb ${i === 0 ? "active" : ""}" data-gallery-idx="${i}">
              Chart ${i + 1}
            </button>`
            )
            .join("")}
        </div>`
      : "";

    const body = $("#pm-body");
    body.innerHTML = `
      <div class="gallery-stage">
        <img id="pm-gallery-img" src="${esc(firstImg.src)}" alt="${esc(firstImg.caption)}" />
        <p id="pm-gallery-cap" class="gallery-caption">${esc(firstImg.caption)}</p>
        ${thumbBtns}
      </div>

      <div class="pipeline-grid">
        ${p.pipeline
          .map(
            (s) => `
          <div class="pipeline-step">
            <div class="pipeline-step-num">${esc(s.step)}</div>
            <div class="pipeline-step-desc">${esc(s.desc)}</div>
          </div>`
          )
          .join("")}
      </div>

      <div>
        <div class="section-kicker" style="margin-bottom:8px;">${esc(p.resultsTable.caption)}</div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>${p.resultsTable.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>
            </thead>
            <tbody>
              ${p.resultsTable.rows
                .map(
                  (row, rIdx) => `
                <tr class="${rIdx === p.resultsTable.highlightRow ? "highlight" : ""}">
                  ${row.map((cell) => `<td>${esc(cell)}</td>`).join("")}
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="case-prose-grid">
        <div class="case-prose">
          <h4>Problem</h4>
          <p>${esc(p.problem)}</p>
        </div>
        <div class="case-prose">
          <h4>Approach</h4>
          <p>${esc(p.approach)}</p>
        </div>
        <div class="case-prose">
          <h4>Dataset &amp; Source</h4>
          <p>${esc(p.dataset)}<br /><span style="font-size:12.5px; color:var(--ink-subtle);">${esc(p.citation)}</span></p>
        </div>
        <div class="case-prose">
          <h4>Key Finding &amp; Trade-off</h4>
          <p>${esc(p.finding)}</p>
        </div>
      </div>

      <div class="code-card">
        <div class="code-bar">
          <span>${esc(p.filename)}</span>
          <button type="button" id="pm-copy-code" class="code-copy-btn">Copy snippet</button>
        </div>
        <pre><code>${esc(p.code)}</code></pre>
      </div>
    `;

    $$(".gallery-thumb", body).forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.galleryIdx);
        const item = p.gallery[idx];
        $("#pm-gallery-img").src = item.src;
        $("#pm-gallery-img").alt = item.caption;
        $("#pm-gallery-cap").textContent = item.caption;
        $$(".gallery-thumb", body).forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    $("#pm-copy-code").addEventListener("click", () => copyText(p.code, "Code snippet copied"));

    const footer = $("#pm-footer");
    footer.innerHTML = `
      <span style="font-family:var(--font-mono); font-size:12px; color:var(--ink-muted);">Krish-W4U/${esc(p.repoName)}</span>
      <div style="display:flex; flex-wrap:wrap; gap:10px;">
        ${p.links.notebook ? `<a href="${esc(p.links.notebook)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Open Notebook ↗</a>` : ""}
        ${p.links.demo ? `<a href="${esc(p.links.demo)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Live Showcase ↗</a>` : ""}
        <a href="${esc(p.links.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">View GitHub Repo ↗</a>
      </div>
    `;

    openModal("#project-modal");
  }

  function openNoteModal(noteId) {
    const n = state.data.notes.find((x) => x.id === noteId);
    if (!n) return;

    $("#nm-kicker").textContent = `${n.tag} · ${n.date} · ${n.readTime}`;
    $("#nm-title").textContent = n.title;

    const body = $("#nm-body");
    body.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:14px; font-size:15px; color:var(--ink-secondary); line-height:1.72;">
        ${n.body.map((para) => `<p style="margin:0;">${esc(para)}</p>`).join("")}
      </div>
      <div class="formula-box">${esc(n.formula)}</div>
      <div class="code-card">
        <div class="code-bar">
          <span>example.py</span>
          <button type="button" id="nm-copy-code" class="code-copy-btn">Copy code</button>
        </div>
        <pre><code>${esc(n.code)}</code></pre>
      </div>
    `;

    $("#nm-copy-code").addEventListener("click", () => copyText(n.code, "Code copied"));
    openModal("#note-modal");
  }

  function initModals() {
    $("#pm-close")?.addEventListener("click", () => closeModal("#project-modal"));
    $("#nm-close")?.addEventListener("click", () => closeModal("#note-modal"));
    $("#rm-close")?.addEventListener("click", () => closeModal("#resume-modal"));
    $("#open-resume-btn")?.addEventListener("click", () => openModal("#resume-modal"));
    $("#print-resume-btn")?.addEventListener("click", () => window.print());

    ["#project-modal", "#note-modal", "#resume-modal"].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("click", (e) => {
        if (e.target === el) closeModal(id);
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeModal("#project-modal");
        closeModal("#note-modal");
        closeModal("#resume-modal");
      }
    });
  }

  /* Contact & Copy Email */
  function initContact() {
    const email = state.data.profile.email || "karmurwar06@gmail.com";
    $("#copy-email-hero")?.addEventListener("click", () => copyText(email, `Copied ${email}`));
    $("#copy-email-contact")?.addEventListener("click", () => copyText(email, `Copied ${email}`));

    $("#contact-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("#msg-name").value.trim();
      const sender = $("#msg-email").value.trim();
      const message = $("#msg-body").value.trim();
      const subject = encodeURIComponent(`Portfolio inquiry from ${name}`);
      const body = encodeURIComponent(`${message}\n\n— ${name}\n${sender}`);
      window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
      showToast("Opening email draft…");
    });
  }

  /* Bootstrap */
  async function boot() {
    initTheme();
    initMobileNav();
    initModals();
    initLab();

    try {
      const res = await fetch("./data/portfolio.json", { cache: "no-store" });
      if (res.ok) {
        state.data = await res.json();
      }
    } catch (err) {
      console.warn("Could not load portfolio.json:", err);
    }

    renderStats();
    renderFilters();
    renderProjects();
    renderRepos();
    renderSkills();
    renderJourney();
    renderNotes();
    renderResume();
    initContact();
    initScrollSpy();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
