/* =========================================================================
 * Krish Armurwar — Data Science Portfolio (app.js)
 * Edit your content inside data/portfolio.json — no need to touch this file!
 * ========================================================================= */
(() => {
  "use strict";

  const STORAGE_KEY = "ds_portfolio_profile_v3";

  let DEFAULT_PROFILE = {};
  let PROJECTS = [];
  let SKILLS = [];
  let COURSEWORK = [];
  let CERTS = [];
  let EXPERIENCE = [];
  let ARTICLES = [];

        /* ------------------------------------------------------------------
       * 2. STATE & HELPERS
       * ------------------------------------------------------------------ */
let profile = null;
      let activeCategory = "All";
      let activeSkillFilter = "";
      let activeSearch = "";
      let activeSort = "featured";
      let currentProject = null;
      let heroMode = "poly";
      let heroHoverIdx = -1;
      let selectedTopic = "ML / DS Role";

      const $ = (sel, ctx = document) => ctx.querySelector(sel);
      const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

      function loadProfile() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) return { ...DEFAULT_PROFILE };
          return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
        } catch {
          return { ...DEFAULT_PROFILE };
        }
      }

      function saveProfile(next) {
        profile = { ...DEFAULT_PROFILE, ...next };
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        } catch {
          /* Ignore storage errors in restricted sandboxes */
        }
        renderProfile();
        renderResume();
      }

      function escapeHTML(str) {
        return String(str)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
      }

      function getInitials(name) {
        return name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || "")
          .join("") || "DS";
      }

      function getThemeColors() {
        const cs = getComputedStyle(document.documentElement);
        const read = (v) => cs.getPropertyValue(v).trim();
        const isLight = document.documentElement.classList.contains("light");
        return {
          isLight,
          fg: read("--foreground") || (isLight ? "#111827" : "#f3f4f6"),
          muted: read("--muted-foreground") || (isLight ? "#6b7280" : "#9ca3af"),
          border: read("--border") || (isLight ? "#e5e7eb" : "#374151"),
          card: read("--card") || (isLight ? "#ffffff" : "#1f2937"),
          primary: read("--primary") || (isLight ? "#2563eb" : "#60a5fa"),
          success: read("--success") || "#10b981",
          warning: read("--warning") || "#f59e0b",
          error: read("--error") || "#ef4444",
          c1: read("--chart-1") || "#3b82f6",
          c2: read("--chart-2") || "#10b981",
          c3: read("--chart-3") || "#f59e0b",
          c4: read("--chart-4") || "#ef4444",
          c5: read("--chart-5") || "#06b6d4",
          c6: read("--chart-6") || "#f97316"
        };
      }

      function showToast(message) {
        const container = $("#toast-container");
        const el = document.createElement("div");
        el.className = "toast-item flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] text-xs font-medium surface-elevated";
        el.innerHTML = `<svg class="w-3.5 h-3.5 text-[var(--success)] shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg><span>${escapeHTML(message)}</span>`;
        container.appendChild(el);
        setTimeout(() => {
          el.style.opacity = "0";
          el.style.transition = "opacity 200ms ease";
          setTimeout(() => el.remove(), 220);
        }, 2600);
      }

      async function copyText(text, successMsg) {
        try {
          await navigator.clipboard.writeText(text);
          showToast(successMsg);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
          showToast(successMsg);
        }
      }

      function setupHiDPICanvas(canvas) {
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(rect.width, 10);
        const h = Math.max(rect.height, 10);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        const ctx = canvas.getContext("2d");
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return { ctx, w, h };
      }

      /* Deterministic PRNG for reproducible interactive sims */
      function mulberry32(seed) {
        return function () {
          let t = (seed += 0x6d2b79f5);
          t = Math.imul(t ^ (t >>> 15), t | 1);
          t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }

      function randn(rng) {
        const u = Math.max(rng(), 1e-7);
        const v = rng();
        return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
      }

      /* ------------------------------------------------------------------
       * 3. RENDER PROFILE, STATS, PROJECTS, SKILLS, TIMELINE, ARTICLES
       * ------------------------------------------------------------------ */
      function renderProfile() {
        document.title = `${profile.name} — Data Science Portfolio`;
        $("#nav-monogram").textContent = getInitials(profile.name);
        $("#nav-name").textContent = profile.name;
        $("#hero-meta").textContent = profile.meta;
        $("#hero-name").textContent = profile.name;
        $("#hero-headline").textContent = profile.headline;
        $("#hero-bio").textContent = profile.bio;
        $("#hero-availability").innerHTML = `<svg class="w-3 h-3 shrink-0" fill="currentColor" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4"/></svg>${escapeHTML(profile.availability)}`;
        $("#link-github").href = profile.github;
        $("#link-linkedin").href = profile.linkedin;
        $("#link-kaggle").href = profile.kaggle;
        $("#contact-email-link").href = `mailto:${profile.email}`;
        $("#contact-email-link").textContent = profile.email;
        $("#contact-location").textContent = profile.location;
        $("#footer-copy").textContent = `© 2026 ${profile.name} · Built as an interactive Data Science portfolio.`;

        const stats = [
          { value: "6", label: "End-to-End Case Studies", sub: "Forecasting, Causal, NLP, Vision" },
          { value: profile.cgpa, label: "Academic Standing", sub: "Dean's Merit List" },
          { value: profile.kaggleStat, label: "Kaggle Benchmark Rank", sub: "Tabular & Time-Series" },
          { value: "3", label: "Industry & Lab Roles", sub: "1.4M+ daily rows in production" }
        ];
        $("#hero-stats").innerHTML = stats
          .map(
            (s, i) => `
            <div class="${i > 0 ? "sm:border-l sm:border-[var(--card-border)] sm:pl-6" : ""} space-y-1">
              <div class="text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums">${escapeHTML(s.value)}</div>
              <div class="text-xs font-medium text-[var(--foreground)]">${escapeHTML(s.label)}</div>
              <div class="text-xs text-[var(--muted-foreground)]">${escapeHTML(s.sub)}</div>
            </div>`
          )
          .join("");
      }

      function sparkSVG(type) {
        if (type === "forecast") {
          return `<svg viewBox="0 0 220 58" class="w-full h-14" aria-hidden="true">
            <path d="M8,44 L36,38 L64,41 L92,26 L120,30 L148,16 L176,22 L212,11 L212,26 L176,34 L148,29 L120,42 L92,38 L64,49 L36,47 L8,51 Z" fill="var(--chart-1)" opacity="0.16"/>
            <polyline points="8,47 36,42 64,45 92,32 120,36 148,22 176,28 212,18" fill="none" stroke="var(--chart-1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <polyline points="8,49 36,41 64,44 92,29 120,38 148,19 176,26 212,15" fill="none" stroke="var(--chart-2)" stroke-width="1.5" stroke-dasharray="3,3"/>
          </svg>`;
        }
        if (type === "bars") {
          return `<svg viewBox="0 0 220 58" class="w-full h-14" aria-hidden="true">
            <rect x="14" y="34" width="28" height="18" rx="3" fill="var(--chart-1)" opacity="0.35"/>
            <rect x="54" y="26" width="28" height="26" rx="3" fill="var(--chart-1)" opacity="0.5"/>
            <rect x="94" y="21" width="28" height="31" rx="3" fill="var(--chart-1)" opacity="0.65"/>
            <rect x="134" y="13" width="28" height="39" rx="3" fill="var(--chart-1)" opacity="0.82"/>
            <rect x="174" y="6" width="28" height="46" rx="3" fill="var(--chart-2)"/>
          </svg>`;
        }
        if (type === "uplift") {
          return `<svg viewBox="0 0 220 58" class="w-full h-14" aria-hidden="true">
            <line x1="10" y1="50" x2="210" y2="10" stroke="var(--muted-foreground)" stroke-width="1.2" stroke-dasharray="3,3" opacity="0.7"/>
            <path d="M10,50 Q65,12 135,11 T210,10" fill="none" stroke="var(--chart-2)" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M10,50 Q80,30 145,21 T210,10" fill="none" stroke="var(--chart-1)" stroke-width="1.6" opacity="0.8"/>
          </svg>`;
        }
        if (type === "roc") {
          return `<svg viewBox="0 0 220 58" class="w-full h-14" aria-hidden="true">
            <line x1="14" y1="50" x2="206" y2="8" stroke="var(--muted-foreground)" stroke-width="1.2" stroke-dasharray="3,3" opacity="0.6"/>
            <path d="M14,50 L26,18 L52,11 L108,8 L206,8 L206,50 Z" fill="var(--chart-1)" opacity="0.14"/>
            <path d="M14,50 L26,18 L52,11 L108,8 L206,8" fill="none" stroke="var(--chart-1)" stroke-width="2.2" stroke-linecap="round"/>
          </svg>`;
        }
        return `<svg viewBox="0 0 220 58" class="w-full h-14" aria-hidden="true">
          <path d="M10,50 Q30,50 48,14 Q64,34 86,44 Q112,49 156,50 L210,50" fill="var(--chart-3)" opacity="0.18"/>
          <path d="M10,50 Q30,50 48,14 Q64,34 86,44 Q112,49 156,50 L210,50" fill="none" stroke="var(--chart-3)" stroke-width="2"/>
          <line x1="138" y1="8" x2="138" y2="52" stroke="var(--error)" stroke-width="1.4" stroke-dasharray="3,2"/>
        </svg>`;
      }

      function renderProjectFilters() {
        const cats = ["All", "Time Series", "NLP & LLMs", "Causal / Stats", "Machine Learning", "Data Viz & BI"];
        $("#project-filters").innerHTML = cats
          .map((c) => {
            const active = c === activeCategory;
            return `<button type="button" data-cat="${escapeHTML(c)}" role="tab" aria-selected="${active}" class="cat-btn focus-ring px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              active
                ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                : "bg-[var(--content)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }">${escapeHTML(c)}</button>`;
          })
          .join("");
      }

      function renderProjects() {
        const q = activeSearch.trim().toLowerCase();
        let list = PROJECTS.filter((p) => {
          const catOk = activeCategory === "All" || p.category === activeCategory;
          const skillOk = !activeSkillFilter || p.stack.some((s) => s.toLowerCase() === activeSkillFilter.toLowerCase());
          const searchOk =
            !q ||
            [p.title, p.subtitle, p.summary, p.category, ...p.stack].join(" ").toLowerCase().includes(q);
          return catOk && skillOk && searchOk;
        });

        if (activeSort === "recent") {
          list.sort((a, b) => Number(b.year) - Number(a.year) || b.impactScore - a.impactScore);
        } else if (activeSort === "impact") {
          list.sort((a, b) => b.impactScore - a.impactScore);
        } else {
          list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.impactScore - a.impactScore);
        }

        $("#project-count-label").textContent = `Showing ${list.length} of ${PROJECTS.length} projects`;
        const banner = $("#active-skill-banner");
        if (activeSkillFilter) {
          banner.classList.remove("hidden");
          $("#active-skill-name").textContent = activeSkillFilter;
        } else {
          banner.classList.add("hidden");
        }

        const grid = $("#projects-grid");
        const empty = $("#projects-empty");

        if (!list.length) {
          grid.innerHTML = "";
          empty.classList.remove("hidden");
          return;
        }
        empty.classList.add("hidden");

        grid.innerHTML = list
          .map(
            (p) => `
          <article class="group flex flex-col rounded-lg border border-[var(--border)] bg-[var(--card)] overflow-hidden surface-subtle hover:border-[var(--primary)]/50 transition-colors">
            <div class="px-4 pt-4 pb-2 border-b border-[var(--card-border)] bg-[var(--content)]/35">
              <div class="flex items-center justify-between gap-2 text-xs mb-2">
                <span class="font-medium text-[var(--muted-foreground)]">${escapeHTML(p.category)}</span>
                <span class="font-mono tabular-nums text-[var(--muted-foreground)]">${escapeHTML(p.year)}</span>
              </div>
              ${sparkSVG(p.sparkType)}
            </div>

            <div class="p-4 sm:p-5 flex-1 flex flex-col space-y-3">
              <div>
                <h3 class="text-[15px] font-semibold leading-snug tracking-tight group-hover:text-[var(--primary)] transition-colors">
                  <button type="button" data-open-project="${p.id}" class="text-left focus-ring rounded">${escapeHTML(p.title)}</button>
                </h3>
                <p class="text-xs text-[var(--muted-foreground)] mt-1 leading-relaxed">${escapeHTML(p.summary)}</p>
              </div>

              <div class="pt-2 border-t border-[var(--card-border)] flex items-baseline justify-between gap-2 tabular-nums">
                <span class="text-base font-semibold font-mono text-[var(--foreground)]">${escapeHTML(p.impactMetric)}</span>
                <span class="text-xs text-[var(--muted-foreground)] text-right">${escapeHTML(p.impactLabel)}</span>
              </div>

              <div class="flex flex-wrap gap-1.5">
                ${p.stack
                  .slice(0, 4)
                  .map(
                    (s) =>
                      `<span class="px-2 py-0.5 rounded border border-[var(--card-border)] bg-[var(--content)]/70 text-xs text-[var(--muted-foreground)]">${escapeHTML(s)}</span>`
                  )
                  .join("")}
                ${p.stack.length > 4 ? `<span class="px-1.5 py-0.5 text-xs text-[var(--muted-foreground)]">+${p.stack.length - 4}</span>` : ""}
              </div>

              <div class="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-[var(--card-border)]">
                <button type="button" data-open-project="${p.id}" class="focus-ring inline-flex items-center gap-1 text-xs font-semibold text-[var(--link)] hover:underline">
                  Case Study
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
                <a href="${escapeHTML(p.links.github)}" target="_blank" rel="noopener noreferrer" class="focus-ring text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]">Source ↗</a>
              </div>
            </div>
          </article>`
          )
          .join("");
      }

      function renderSkills() {
        const tierDot = {
          Core: "bg-[var(--primary)]",
          Production: "bg-[var(--chart-2)]",
          Working: "bg-[var(--muted-foreground)]"
        };
        $("#skills-grid").innerHTML = SKILLS.map(
          (group) => `
          <div class="space-y-3">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] pb-2 border-b border-[var(--card-border)]">${escapeHTML(group.domain)}</h3>
            <ul class="space-y-2">
              ${group.items
                .map(
                  (sk) => `
                <li>
                  <button type="button" data-skill-filter="${escapeHTML(sk.name)}" class="focus-ring w-full flex items-center justify-between gap-3 py-1 px-1.5 -mx-1.5 rounded hover:bg-[var(--content)] text-left transition-colors group">
                    <span class="flex items-center gap-2 min-w-0">
                      <span class="w-2 h-2 rounded-full shrink-0 ${tierDot[sk.tier] || "bg-[var(--muted-foreground)]"}"></span>
                      <span class="text-xs font-medium text-[var(--foreground)] group-hover:text-[var(--primary)]">${escapeHTML(sk.name)}</span>
                    </span>
                    <span class="text-xs text-[var(--muted-foreground)] truncate">${escapeHTML(sk.note)}</span>
                  </button>
                </li>`
                )
                .join("")}
            </ul>
          </div>`
        ).join("");

        $("#coursework-list").innerHTML = COURSEWORK.map(
          (c) => `
          <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-[var(--card-border)] bg-[var(--card)]">
            <span class="text-[var(--foreground)]">${escapeHTML(c.name)}</span>
            <span class="font-mono font-semibold text-[var(--primary)] shrink-0">${escapeHTML(c.grade)}</span>
          </div>`
        ).join("");

        $("#certs-list").innerHTML = CERTS.map(
          (ct) => `
          <div class="px-3 py-2.5 rounded-md border border-[var(--card-border)] bg-[var(--card)]">
            <div class="font-medium text-[var(--foreground)]">${escapeHTML(ct.title)}</div>
            <div class="text-[var(--muted-foreground)] mt-0.5">${escapeHTML(ct.meta)}</div>
          </div>`
        ).join("");
      }

      function renderExperience() {
        $("#experience-timeline").innerHTML = EXPERIENCE.map(
          (exp, idx) => `
          <div class="relative pb-8 last:pb-0">
            <span class="absolute -left-[31px] sm:-left-[39px] top-1.5 w-3 h-3 rounded-full border-2 border-[var(--background)] ${
              idx === 0 ? "bg-[var(--primary)]" : "bg-[var(--muted-foreground)]"
            }"></span>
            <div class="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
              <div>
                <h3 class="text-sm sm:text-[15px] font-semibold">${escapeHTML(exp.role)} <span class="text-[var(--muted-foreground)] font-normal">· ${escapeHTML(exp.org)}</span></h3>
              </div>
              <span class="text-xs font-mono text-[var(--muted-foreground)] shrink-0">${escapeHTML(exp.period)}</span>
            </div>
            <p class="text-xs text-[var(--muted-foreground)] mt-1">${escapeHTML(exp.summary)}</p>

            <div class="exp-details ${idx < 2 ? "" : "hidden"} mt-3 space-y-1.5 text-xs text-[var(--foreground)]/90">
              <ul class="space-y-1.5 list-disc pl-4">
                ${exp.bullets.map((b) => `<li>${escapeHTML(b)}</li>`).join("")}
              </ul>
              <div class="flex flex-wrap gap-1.5 pt-2">
                ${exp.stack
                  .map(
                    (s) =>
                      `<span class="px-2 py-0.5 rounded bg-[var(--content)] text-[var(--muted-foreground)]">${escapeHTML(s)}</span>`
                  )
                  .join("")}
              </div>
            </div>

            <button type="button" data-toggle-exp="${idx}" class="focus-ring mt-2 text-xs font-medium text-[var(--link)] hover:underline">
              ${idx < 2 ? "Hide details" : "Show highlights"}
            </button>
          </div>`
        ).join("");
      }

      function renderArticles() {
        $("#articles-grid").innerHTML = ARTICLES.map(
          (a) => `
          <article class="flex flex-col rounded-lg border border-[var(--border)] bg-[var(--card)] p-5 surface-subtle hover:border-[var(--primary)]/50 transition-colors">
            <div class="flex items-center justify-between gap-2 text-xs text-[var(--muted-foreground)] mb-2.5">
              <span class="font-medium text-[var(--primary)]">${escapeHTML(a.tag)}</span>
              <span class="font-mono">${escapeHTML(a.readTime)}</span>
            </div>
            <h3 class="text-[15px] font-semibold leading-snug">
              <button type="button" data-open-article="${a.id}" class="text-left focus-ring rounded hover:text-[var(--primary)] transition-colors">${escapeHTML(a.title)}</button>
            </h3>
            <p class="text-xs text-[var(--muted-foreground)] mt-2 leading-relaxed flex-1">${escapeHTML(a.excerpt)}</p>
            <div class="mt-4 pt-3 border-t border-[var(--card-border)] flex items-center justify-between text-xs">
              <span class="text-[var(--muted-foreground)]">${escapeHTML(a.date)}</span>
              <button type="button" data-open-article="${a.id}" class="focus-ring font-medium text-[var(--link)] hover:underline">Read note →</button>
            </div>
          </article>`
        ).join("");
      }

      function renderResume() {
        $("#print-resume-area").innerHTML = `
          <div class="border-b print-border border-[var(--border)] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 class="text-xl font-bold tracking-tight">${escapeHTML(profile.name)}</h2>
              <p class="print-muted text-[var(--muted-foreground)] mt-0.5">${escapeHTML(profile.meta)}</p>
            </div>
            <div class="print-muted text-[var(--muted-foreground)] sm:text-right space-y-0.5">
              <div>${escapeHTML(profile.email)}</div>
              <div>${escapeHTML(profile.github.replace(/^https?:\/\//, ""))}</div>
              <div>${escapeHTML(profile.linkedin.replace(/^https?:\/\//, ""))}</div>
            </div>
          </div>

          <section class="space-y-1">
            <h3 class="font-bold uppercase tracking-wider text-xs border-b print-border border-[var(--card-border)] pb-1">Summary</h3>
            <p class="pt-1">${escapeHTML(profile.bio)}</p>
          </section>

          <section class="space-y-2.5">
            <h3 class="font-bold uppercase tracking-wider text-xs border-b print-border border-[var(--card-border)] pb-1">Experience &amp; Research</h3>
            ${EXPERIENCE.filter((e) => e.type !== "Education")
              .map(
                (e) => `
              <div>
                <div class="flex justify-between gap-2 font-semibold">
                  <span>${escapeHTML(e.role)} — ${escapeHTML(e.org)}</span>
                  <span class="font-normal font-mono print-muted text-[var(--muted-foreground)]">${escapeHTML(e.period)}</span>
                </div>
                <ul class="list-disc pl-4 mt-1 space-y-0.5">
                  ${e.bullets.map((b) => `<li>${escapeHTML(b)}</li>`).join("")}
                </ul>
              </div>`
              )
              .join("")}
          </section>

          <section class="space-y-2">
            <h3 class="font-bold uppercase tracking-wider text-xs border-b print-border border-[var(--card-border)] pb-1">Selected Projects</h3>
            ${PROJECTS.slice(0, 4)
              .map(
                (p) => `
              <div>
                <div class="flex justify-between gap-2 font-semibold">
                  <span>${escapeHTML(p.title)} <span class="font-normal print-muted text-[var(--muted-foreground)]">(${escapeHTML(p.stack.slice(0, 3).join(", "))})</span></span>
                  <span class="font-mono">${escapeHTML(p.impactMetric)}</span>
                </div>
                <p class="mt-0.5">${escapeHTML(p.summary)}</p>
              </div>`
              )
              .join("")}
          </section>

          <section class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <h3 class="font-bold uppercase tracking-wider text-xs border-b print-border border-[var(--card-border)] pb-1 mb-1.5">Education</h3>
              <p class="font-semibold">B.Tech, Data Science &amp; Engineering</p>
              <p class="print-muted text-[var(--muted-foreground)]">CGPA: ${escapeHTML(profile.cgpa)} · Expected 2027</p>
            </div>
            <div>
              <h3 class="font-bold uppercase tracking-wider text-xs border-b print-border border-[var(--card-border)] pb-1 mb-1.5">Core Skills</h3>
              <p>Python, SQL, PyTorch, LightGBM, XGBoost, Scikit-learn, DuckDB, dbt, Causal Inference, A/B Testing, FastAPI, Docker</p>
            </div>
          </section>`;
      }

      /* ------------------------------------------------------------------
       * 4. MATH HELPERS: POLYNOMIAL RIDGE REGRESSION
       * ------------------------------------------------------------------ */
      function solveLinearSystem(A, b) {
        const n = b.length;
        const M = A.map((row, i) => [...row, b[i]]);
        for (let i = 0; i < n; i++) {
          let maxRow = i;
          for (let k = i + 1; k < n; k++) {
            if (Math.abs(M[k][i]) > Math.abs(M[maxRow][i])) maxRow = k;
          }
          [M[i], M[maxRow]] = [M[maxRow], M[i]];
          const pivot = M[i][i] || 1e-12;
          for (let k = i + 1; k < n; k++) {
            const factor = M[k][i] / pivot;
            for (let j = i; j <= n; j++) M[k][j] -= factor * M[i][j];
          }
        }
        const x = new Array(n).fill(0);
        for (let i = n - 1; i >= 0; i--) {
          let sum = M[i][n];
          for (let j = i + 1; j < n; j++) sum -= M[i][j] * x[j];
          x[i] = sum / (M[i][i] || 1e-12);
        }
        return x;
      }

      function fitPolyRidge(xs, ys, degree, lambda = 1e-6) {
        const m = degree + 1;
        const XTX = Array.from({ length: m }, () => new Array(m).fill(0));
        const XTy = new Array(m).fill(0);
        for (let i = 0; i < xs.length; i++) {
          const xp = [1];
          for (let d = 1; d < m; d++) xp.push(xp[d - 1] * xs[i]);
          for (let r = 0; r < m; r++) {
            XTy[r] += xp[r] * ys[i];
            for (let c = 0; c < m; c++) XTX[r][c] += xp[r] * xp[c];
          }
        }
        for (let d = 1; d < m; d++) XTX[d][d] += lambda;
        return solveLinearSystem(XTX, XTy);
      }

      function evalPoly(coeffs, x) {
        let val = 0;
        let p = 1;
        for (let i = 0; i < coeffs.length; i++) {
          val += coeffs[i] * p;
          p *= x;
        }
        return val;
      }

      /* ------------------------------------------------------------------
       * 5. HERO INTERACTIVE FIT PREVIEW
       * ------------------------------------------------------------------ */
      const heroPts = (() => {
        const rng = mulberry32(2027);
        const pts = [];
        for (let i = 0; i < 24; i++) {
          const x = -1 + (2 * i) / 23 + (rng() - 0.5) * 0.04;
          const xc = Math.max(-1, Math.min(1, x));
          const trueY = Math.sin(xc * Math.PI * 0.95) * 0.72 + 0.12 * xc;
          pts.push({ x: xc, y: trueY + randn(rng) * 0.16, trueY });
        }
        return pts;
      })();

      function drawHeroCanvas() {
        const canvas = $("#hero-fit-canvas");
        if (!canvas) return;
        const { ctx, w, h } = setupHiDPICanvas(canvas);
        const C = getThemeColors();
        const pad = { l: 30, r: 16, t: 18, b: 26 };
        const pw = w - pad.l - pad.r;
        const ph = h - pad.t - pad.b;

        const mapX = (x) => pad.l + ((x + 1.05) / 2.1) * pw;
        const mapY = (y) => pad.t + ((1.25 - y) / 2.5) * ph;

        ctx.clearRect(0, 0, w, h);

        // Minimal horizontal baseline rules
        ctx.strokeStyle = C.border;
        ctx.lineWidth = 1;
        [-1, 0, 1].forEach((yv) => {
          const py = mapY(yv);
          ctx.beginPath();
          ctx.moveTo(pad.l, py);
          ctx.lineTo(w - pad.r, py);
          ctx.stroke();
        });

        // Axis labels (12px min)
        ctx.fillStyle = C.muted;
        ctx.font = "12px ui-monospace, monospace";
        ctx.textAlign = "right";
        ctx.fillText("1", pad.l - 6, mapY(1) + 4);
        ctx.fillText("0", pad.l - 6, mapY(0) + 4);
        ctx.fillText("-1", pad.l - 6, mapY(-1) + 4);

        const deg = heroMode === "linear" ? 1 : heroMode === "poly" ? 3 : 11;
        const lam = heroMode === "overfit" ? 1e-10 : 1e-5;
        const xs = heroPts.map((p) => p.x);
        const ys = heroPts.map((p) => p.y);
        const wts = fitPolyRidge(xs, ys, deg, lam);

        // True curve (subtle dashed)
        ctx.save();
        ctx.strokeStyle = C.muted;
        ctx.lineWidth = 1.3;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const x = -1 + (2 * i) / 80;
          const y = Math.sin(x * Math.PI * 0.95) * 0.72 + 0.12 * x;
          i === 0 ? ctx.moveTo(mapX(x), mapY(y)) : ctx.lineTo(mapX(x), mapY(y));
        }
        ctx.stroke();
        ctx.restore();

        // Fitted curve
        ctx.strokeStyle = heroMode === "overfit" ? C.error : heroMode === "linear" ? C.warning : C.primary;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 120; i++) {
          const x = -1 + (2 * i) / 120;
          const y = Math.max(-1.35, Math.min(1.35, evalPoly(wts, x)));
          i === 0 ? ctx.moveTo(mapX(x), mapY(y)) : ctx.lineTo(mapX(x), mapY(y));
        }
        ctx.stroke();

        // Residuals & data points
        const yMean = ys.reduce((a, b) => a + b, 0) / ys.length;
        let sse = 0, sst = 0;
        heroPts.forEach((p, idx) => {
          const pred = evalPoly(wts, p.x);
          sse += (p.y - pred) ** 2;
          sst += (p.y - yMean) ** 2;
          const px = mapX(p.x);
          const py = mapY(p.y);
          const pyHat = mapY(Math.max(-1.35, Math.min(1.35, pred)));

          if (idx === heroHoverIdx) {
            ctx.strokeStyle = C.fg;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px, pyHat);
            ctx.stroke();
          }

          ctx.fillStyle = idx === heroHoverIdx ? C.primary : C.c1;
          ctx.beginPath();
          ctx.arc(px, py, idx === heroHoverIdx ? 5.5 : 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = C.card;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        });

        const rmse = Math.sqrt(sse / ys.length);
        const r2 = Math.max(0, 1 - sse / sst);
        $("#hero-r2").textContent = r2.toFixed(2);
        $("#hero-rmse").textContent = rmse.toFixed(2);
        const noteEl = $("#hero-fit-note");
        if (heroMode === "linear") {
          noteEl.textContent = "High bias (underfit)";
          noteEl.className = "font-medium text-[var(--warning)]";
        } else if (heroMode === "poly") {
          noteEl.textContent = "Balanced generalization";
          noteEl.className = "font-medium text-[var(--success)]";
        } else {
          noteEl.textContent = "High variance (memorizing noise)";
          noteEl.className = "font-medium text-[var(--error)]";
        }

        if (heroHoverIdx >= 0) {
          const p = heroPts[heroHoverIdx];
          const err = (p.y - evalPoly(wts, p.x)).toFixed(2);
          ctx.fillStyle = C.fg;
          ctx.font = "12px ui-monospace, monospace";
          ctx.textAlign = "left";
          ctx.fillText(`x=${p.x.toFixed(2)}  err=${err}`, pad.l + 6, pad.t + 14);
        }
      }

      /* ------------------------------------------------------------------
       * 6. ML LAB 1: ROC & THRESHOLD EXPLORER
       * ------------------------------------------------------------------ */
      let rocPreset = "balanced";
      let rocSamples = [];

      function buildRocData(preset) {
        const cfg = {
          balanced: { posRate: 0.45, muNeg: 0.30, sdNeg: 0.16, muPos: 0.72, sdPos: 0.16, cFP: 10, cFN: 15, seed: 101 },
          imbalanced: { posRate: 0.08, muNeg: 0.24, sdNeg: 0.15, muPos: 0.68, sdPos: 0.18, cFP: 8, cFN: 120, seed: 202 },
          medical: { posRate: 0.22, muNeg: 0.31, sdNeg: 0.17, muPos: 0.70, sdPos: 0.17, cFP: 20, cFN: 100, seed: 303 }
        }[preset];
        const rng = mulberry32(cfg.seed);
        const out = [];
        for (let i = 0; i < 500; i++) {
          const y = rng() < cfg.posRate ? 1 : 0;
          const raw = y === 1 ? cfg.muPos + randn(rng) * cfg.sdPos : cfg.muNeg + randn(rng) * cfg.sdNeg;
          const score = Math.max(0.01, Math.min(0.99, raw));
          out.push({ y, score });
        }
        return { samples: out, cfg };
      }

      function computeRocCurve(samples) {
        const pos = samples.filter((s) => s.y === 1).length || 1;
        const neg = samples.length - pos || 1;
        const pts = [];
        for (let k = 0; k <= 100; k++) {
          const t = 1 - k / 100;
          let tp = 0, fp = 0;
          for (let i = 0; i < samples.length; i++) {
            if (samples[i].score >= t) {
              samples[i].y === 1 ? tp++ : fp++;
            }
          }
          pts.push({ fpr: fp / neg, tpr: tp / pos, t });
        }
        let auc = 0;
        for (let i = 1; i < pts.length; i++) {
          auc += ((pts[i].fpr - pts[i - 1].fpr) * (pts[i].tpr + pts[i - 1].tpr)) / 2;
        }
        return { pts, auc };
      }

      let rocCache = null;

      function updateRocLab() {
        if (!rocCache) rocCache = buildRocData(rocPreset);
        const { samples, cfg } = rocCache;
        const tau = parseFloat($("#roc-threshold").value);
        $("#roc-threshold-val").textContent = tau.toFixed(2);

        let tp = 0, fp = 0, tn = 0, fn = 0;
        for (const s of samples) {
          const pred = s.score >= tau ? 1 : 0;
          if (s.y === 1 && pred === 1) tp++;
          else if (s.y === 0 && pred === 1) fp++;
          else if (s.y === 0 && pred === 0) tn++;
          else fn++;
        }

        const prec = tp + fp ? tp / (tp + fp) : 1;
        const rec = tp + fn ? tp / (tp + fn) : 0;
        const fpr = fp + tn ? fp / (fp + tn) : 0;
        const f1 = prec + rec ? (2 * prec * rec) / (prec + rec) : 0;
        const acc = (tp + tn) / samples.length;
        const cost = fp * cfg.cFP + fn * cfg.cFN;

        $("#cm-tp").textContent = tp;
        $("#cm-fp").textContent = fp;
        $("#cm-tn").textContent = tn;
        $("#cm-fn").textContent = fn;
        $("#metric-precision").textContent = (prec * 100).toFixed(1) + "%";
        $("#metric-recall").textContent = (rec * 100).toFixed(1) + "%";
        $("#metric-f1").textContent = f1.toFixed(3);
        $("#metric-fpr").textContent = (fpr * 100).toFixed(1) + "%";
        $("#metric-acc").textContent = (acc * 100).toFixed(1) + "%";
        $("#metric-cost").textContent = "$" + cost.toLocaleString();

        const insight = {
          balanced: `With balanced classes, τ ≈ 0.50 balances precision and recall. Lowering τ boosts recall at the expense of extra false approvals.`,
          imbalanced: `At only 8% fraud prevalence, accuracy stays high even when recall collapses! With FN cost $${cfg.cFN} vs FP $${cfg.cFP}, dropping τ toward ~0.35 saves substantial fraud loss.`,
          medical: `In clinical screening, missing a positive case costs 5× a follow-up test ($${cfg.cFN} vs $${cfg.cFP}). Optimal expected cost sits well below 0.50 — prioritize recall.`
        }[rocPreset];
        $("#roc-insight").textContent = insight;

        // Draw Histogram
        const hCanvas = $("#roc-hist-canvas");
        if (hCanvas.offsetParent !== null) {
          const { ctx, w, h } = setupHiDPICanvas(hCanvas);
          const C = getThemeColors();
          const pad = { l: 34, r: 14, t: 16, b: 26 };
          const pw = w - pad.l - pad.r;
          const ph = h - pad.t - pad.b;
          const bins = 20;
          const negBins = new Array(bins).fill(0);
          const posBins = new Array(bins).fill(0);
          samples.forEach((s) => {
            const bi = Math.min(bins - 1, Math.floor(s.score * bins));
            s.y === 1 ? posBins[bi]++ : negBins[bi]++;
          });
          const maxCount = Math.max(...negBins, ...posBins, 1);

          ctx.clearRect(0, 0, w, h);
          const bw = pw / bins;
          for (let i = 0; i < bins; i++) {
            const x = pad.l + i * bw;
            const nh = (negBins[i] / maxCount) * ph;
            const phBar = (posBins[i] / maxCount) * ph;
            ctx.fillStyle = C.c1;
            ctx.globalAlpha = 0.55;
            ctx.fillRect(x + 1, pad.t + ph - nh, bw - 2, nh);
            ctx.fillStyle = C.c2;
            ctx.globalAlpha = 0.72;
            ctx.fillRect(x + 1, pad.t + ph - phBar, bw - 2, phBar);
          }
          ctx.globalAlpha = 1;

          // Threshold line
          const tx = pad.l + tau * pw;
          ctx.strokeStyle = C.fg;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(tx, pad.t);
          ctx.lineTo(tx, pad.t + ph);
          ctx.stroke();

          ctx.fillStyle = C.fg;
          ctx.font = "12px ui-monospace, monospace";
          ctx.textAlign = tx > w - 70 ? "right" : "left";
          ctx.fillText(`τ=${tau.toFixed(2)}`, tx + (tx > w - 70 ? -6 : 6), pad.t + 13);

          // Axes
          ctx.strokeStyle = C.border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pad.l, pad.t + ph);
          ctx.lineTo(w - pad.r, pad.t + ph);
          ctx.stroke();

          ctx.fillStyle = C.muted;
          ctx.textAlign = "center";
          [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
            ctx.fillText(v.toFixed(2), pad.l + v * pw, h - 8);
          });
        }

        // Draw ROC Curve
        const rCanvas = $("#roc-curve-canvas");
        if (rCanvas.offsetParent !== null) {
          const { pts, auc } = computeRocCurve(samples);
          $("#roc-auc-label").textContent = `AUC = ${auc.toFixed(3)}`;
          const { ctx, w, h } = setupHiDPICanvas(rCanvas);
          const C = getThemeColors();
          const pad = { l: 38, r: 16, t: 16, b: 28 };
          const pw = w - pad.l - pad.r;
          const ph = h - pad.t - pad.b;

          ctx.clearRect(0, 0, w, h);

          // Diagonal random baseline
          ctx.save();
          ctx.strokeStyle = C.muted;
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(pad.l, pad.t + ph);
          ctx.lineTo(pad.l + pw, pad.t);
          ctx.stroke();
          ctx.restore();

          // Area fill
          ctx.fillStyle = C.primary;
          ctx.globalAlpha = 0.12;
          ctx.beginPath();
          ctx.moveTo(pad.l, pad.t + ph);
          pts.forEach((p) => ctx.lineTo(pad.l + p.fpr * pw, pad.t + (1 - p.tpr) * ph));
          ctx.lineTo(pad.l + pw, pad.t + ph);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;

          // Curve
          ctx.strokeStyle = C.primary;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          pts.forEach((p, idx) => {
            const px = pad.l + p.fpr * pw;
            const py = pad.t + (1 - p.tpr) * ph;
            idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
          });
          ctx.stroke();

          // Current operating point
          const ox = pad.l + fpr * pw;
          const oy = pad.t + (1 - rec) * ph;
          ctx.fillStyle = C.c2;
          ctx.beginPath();
          ctx.arc(ox, oy, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = C.card;
          ctx.lineWidth = 2;
          ctx.stroke();

          // Axes labels
          ctx.strokeStyle = C.border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pad.l, pad.t);
          ctx.lineTo(pad.l, pad.t + ph);
          ctx.lineTo(pad.l + pw, pad.t + ph);
          ctx.stroke();

          ctx.fillStyle = C.muted;
          ctx.font = "12px ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.fillText("FPR (False Positive Rate)", pad.l + pw / 2, h - 7);
          ctx.textAlign = "right";
          ctx.fillText("1.0", pad.l - 6, pad.t + 6);
          ctx.fillText("0.0", pad.l - 6, pad.t + ph + 2);
        }
      }

      /* ------------------------------------------------------------------
       * 7. ML LAB 2: BIAS-VARIANCE REGRESSION
       * ------------------------------------------------------------------ */
      let bvSeed = 42;
      let bvTrain = [];
      let bvTest = [];

      function buildBvData() {
        const n = parseInt($("#bv-n").value, 10);
        const noise = parseFloat($("#bv-noise").value);
        const rng = mulberry32(bvSeed);
        const trueFn = (x) => Math.sin(x * Math.PI * 1.1) * 0.78 + 0.1 * x;

        bvTrain = [];
        for (let i = 0; i < n; i++) {
          const x = -1 + (2 * i) / (n - 1) + (rng() - 0.5) * 0.08;
          const xc = Math.max(-1, Math.min(1, x));
          bvTrain.push({ x: xc, y: trueFn(xc) + randn(rng) * noise });
        }
        bvTest = [];
        for (let i = 0; i < 36; i++) {
          const x = -1 + rng() * 2;
          bvTest.push({ x, y: trueFn(x) + randn(rng) * noise });
        }
      }

      function mseOf(pts, coeffs) {
        let s = 0;
        for (const p of pts) {
          const e = p.y - evalPoly(coeffs, p.x);
          s += e * e;
        }
        return s / pts.length;
      }

      function updateBvLab() {
        if (!bvTrain.length) buildBvData();
        const deg = parseInt($("#bv-degree").value, 10);
        const noise = parseFloat($("#bv-noise").value);
        const n = parseInt($("#bv-n").value, 10);

        $("#bv-deg-val").textContent = deg;
        $("#bv-noise-val").textContent = noise.toFixed(2);
        $("#bv-n-val").textContent = n;

        const xs = bvTrain.map((p) => p.x);
        const ys = bvTrain.map((p) => p.y);
        const trainErrors = [];
        const testErrors = [];
        for (let d = 1; d <= 10; d++) {
          const w = fitPolyRidge(xs, ys, d, d >= 8 ? 1e-8 : 1e-6);
          trainErrors.push(mseOf(bvTrain, w));
          testErrors.push(Math.min(2.2, mseOf(bvTest, w)));
        }

        const coeffs = fitPolyRidge(xs, ys, deg, deg >= 8 ? 1e-8 : 1e-6);
        const trMse = trainErrors[deg - 1];
        const teMse = testErrors[deg - 1];

        $("#bv-train-mse").textContent = `Train MSE: ${trMse.toFixed(3)}`;
        $("#bv-test-mse").textContent = `Test MSE: ${teMse.toFixed(3)}`;

        const badge = $("#bv-status-badge");
        if (deg <= 2) {
          badge.textContent = "Underfitting";
          badge.className = "text-xs font-medium px-2.5 py-1 rounded border border-[var(--warning)]/40 text-[var(--warning)] bg-[var(--content)] whitespace-nowrap";
        } else if (deg >= 7 || teMse > trMse * 3.8 + 0.12) {
          badge.textContent = "Overfitting";
          badge.className = "text-xs font-medium px-2.5 py-1 rounded border border-[var(--error)]/40 text-[var(--error)] bg-[var(--content)] whitespace-nowrap";
        } else {
          badge.textContent = "Balanced Fit";
          badge.className = "text-xs font-medium px-2.5 py-1 rounded border border-[var(--success)]/40 text-[var(--success)] bg-[var(--content)] whitespace-nowrap";
        }

        // Fit Canvas
        const fCanvas = $("#bv-fit-canvas");
        if (fCanvas.offsetParent !== null) {
          const { ctx, w, h } = setupHiDPICanvas(fCanvas);
          const C = getThemeColors();
          const pad = { l: 34, r: 16, t: 18, b: 26 };
          const pw = w - pad.l - pad.r;
          const ph = h - pad.t - pad.b;
          const mapX = (x) => pad.l + ((x + 1.05) / 2.1) * pw;
          const mapY = (y) => pad.t + ((1.45 - y) / 2.9) * ph;

          ctx.clearRect(0, 0, w, h);
          ctx.strokeStyle = C.border;
          ctx.lineWidth = 1;
          [-1, 0, 1].forEach((v) => {
            const py = mapY(v);
            ctx.beginPath();
            ctx.moveTo(pad.l, py);
            ctx.lineTo(w - pad.r, py);
            ctx.stroke();
          });

          // True signal
          ctx.save();
          ctx.strokeStyle = C.muted;
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let i = 0; i <= 100; i++) {
            const x = -1 + (2 * i) / 100;
            const y = Math.sin(x * Math.PI * 1.1) * 0.78 + 0.1 * x;
            i === 0 ? ctx.moveTo(mapX(x), mapY(y)) : ctx.lineTo(mapX(x), mapY(y));
          }
          ctx.stroke();
          ctx.restore();

          // Holdout test points
          bvTest.forEach((p) => {
            ctx.strokeStyle = C.muted;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(mapX(p.x), mapY(Math.max(-1.4, Math.min(1.4, p.y))), 3, 0, Math.PI * 2);
            ctx.stroke();
          });

          // Fitted curve
          ctx.strokeStyle = C.c2;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          for (let i = 0; i <= 140; i++) {
            const x = -1 + (2 * i) / 140;
            const y = Math.max(-1.5, Math.min(1.5, evalPoly(coeffs, x)));
            i === 0 ? ctx.moveTo(mapX(x), mapY(y)) : ctx.lineTo(mapX(x), mapY(y));
          }
          ctx.stroke();

          // Train points
          bvTrain.forEach((p) => {
            ctx.fillStyle = C.c1;
            ctx.beginPath();
            ctx.arc(mapX(p.x), mapY(Math.max(-1.4, Math.min(1.4, p.y))), 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = C.card;
            ctx.lineWidth = 1.1;
            ctx.stroke();
          });

          ctx.fillStyle = C.muted;
          ctx.font = "12px ui-monospace, monospace";
          ctx.textAlign = "right";
          ctx.fillText("1", pad.l - 6, mapY(1) + 4);
          ctx.fillText("0", pad.l - 6, mapY(0) + 4);
          ctx.fillText("-1", pad.l - 6, mapY(-1) + 4);
        }

        // Error Curve Canvas
        const cCanvas = $("#bv-curve-canvas");
        if (cCanvas.offsetParent !== null) {
          const { ctx, w, h } = setupHiDPICanvas(cCanvas);
          const C = getThemeColors();
          const pad = { l: 42, r: 16, t: 18, b: 28 };
          const pw = w - pad.l - pad.r;
          const ph = h - pad.t - pad.b;
          const maxErr = Math.max(...testErrors, ...trainErrors, 0.3) * 1.12;
          const mapX = (d) => pad.l + ((d - 1) / 9) * pw;
          const mapY = (e) => pad.t + (1 - Math.min(e, maxErr) / maxErr) * ph;

          ctx.clearRect(0, 0, w, h);

          // Highlight current degree
          const hx = mapX(deg);
          ctx.strokeStyle = C.border;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(hx, pad.t);
          ctx.lineTo(hx, pad.t + ph);
          ctx.stroke();

          // Train MSE line
          ctx.strokeStyle = C.c1;
          ctx.lineWidth = 2;
          ctx.beginPath();
          trainErrors.forEach((e, i) => {
            i === 0 ? ctx.moveTo(mapX(i + 1), mapY(e)) : ctx.lineTo(mapX(i + 1), mapY(e));
          });
          ctx.stroke();

          // Test MSE line
          ctx.strokeStyle = C.error;
          ctx.lineWidth = 2;
          ctx.beginPath();
          testErrors.forEach((e, i) => {
            i === 0 ? ctx.moveTo(mapX(i + 1), mapY(e)) : ctx.lineTo(mapX(i + 1), mapY(e));
          });
          ctx.stroke();

          // Current degree dots
          ctx.fillStyle = C.c1;
          ctx.beginPath();
          ctx.arc(hx, mapY(trMse), 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = C.error;
          ctx.beginPath();
          ctx.arc(hx, mapY(teMse), 4.5, 0, Math.PI * 2);
          ctx.fill();

          // Axes
          ctx.strokeStyle = C.border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pad.l, pad.t);
          ctx.lineTo(pad.l, pad.t + ph);
          ctx.lineTo(pad.l + pw, pad.t + ph);
          ctx.stroke();

          ctx.fillStyle = C.muted;
          ctx.font = "12px ui-monospace, monospace";
          ctx.textAlign = "center";
          [1, 3, 5, 7, 10].forEach((d) => ctx.fillText(String(d), mapX(d), h - 8));
          ctx.textAlign = "right";
          ctx.fillText(maxErr.toFixed(1), pad.l - 6, pad.t + 8);
          ctx.fillText("0.0", pad.l - 6, pad.t + ph + 2);

          // Tiny legend top-right
          ctx.textAlign = "right";
          ctx.fillStyle = C.error;
          ctx.fillText("Test MSE", w - pad.r, pad.t + 12);
          ctx.fillStyle = C.c1;
          ctx.fillText("Train MSE", w - pad.r, pad.t + 28);
        }
      }

      /* ------------------------------------------------------------------
       * 8. ML LAB 3: K-MEANS CLUSTERING STEPPER
       * ------------------------------------------------------------------ */
      let kmPreset = "blobs";
      let kmPoints = [];
      let kmCentroids = [];
      let kmAssignments = [];
      let kmIter = 0;
      let kmInertiaHist = [];
      let kmConverged = false;

      function generateKmPoints(preset) {
        const rng = mulberry32(preset === "blobs" ? 11 : preset === "aniso" ? 22 : 33);
        const pts = [];
        if (preset === "blobs") {
          const centers = [
            { x: 0.25, y: 0.30 },
            { x: 0.72, y: 0.32 },
            { x: 0.48, y: 0.74 }
          ];
          centers.forEach((c) => {
            for (let i = 0; i < 32; i++) {
              pts.push({
                x: Math.max(0.05, Math.min(0.95, c.x + randn(rng) * 0.085)),
                y: Math.max(0.05, Math.min(0.95, c.y + randn(rng) * 0.085))
              });
            }
          });
        } else if (preset === "aniso") {
          for (let i = 0; i < 45; i++) {
            const t = rng() * 0.85 + 0.08;
            pts.push({
              x: Math.max(0.05, Math.min(0.95, t + randn(rng) * 0.03)),
              y: Math.max(0.05, Math.min(0.95, 0.2 + 0.45 * t + randn(rng) * 0.03))
            });
          }
          for (let i = 0; i < 45; i++) {
            const t = rng() * 0.85 + 0.08;
            pts.push({
              x: Math.max(0.05, Math.min(0.95, t + randn(rng) * 0.03)),
              y: Math.max(0.05, Math.min(0.95, 0.48 + 0.42 * t + randn(rng) * 0.03))
            });
          }
        } else {
          for (let i = 0; i < 42; i++) {
            const a = (i / 42) * Math.PI * 2;
            const r = 0.14 + randn(rng) * 0.018;
            pts.push({ x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r });
          }
          for (let i = 0; i < 64; i++) {
            const a = (i / 64) * Math.PI * 2;
            const r = 0.36 + randn(rng) * 0.02;
            pts.push({ x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r });
          }
        }
        return pts;
      }

      function initKmCentroids() {
        const k = parseInt($("#km-k").value, 10);
        kmCentroids = [];
        kmAssignments = new Array(kmPoints.length).fill(-1);
        kmIter = 0;
        kmInertiaHist = [];
        kmConverged = false;
        const pool = [...kmPoints];
        for (let i = 0; i < k; i++) {
          if (pool.length) {
            const idx = Math.floor(Math.random() * pool.length);
            const p = pool.splice(idx, 1)[0];
            kmCentroids.push({ x: p.x, y: p.y });
          } else {
            kmCentroids.push({ x: 0.15 + Math.random() * 0.7, y: 0.15 + Math.random() * 0.7 });
          }
        }
        assignKm();
        drawKmLab();
      }

      function assignKm() {
        let inertia = 0;
        kmAssignments = kmPoints.map((p) => {
          let best = 0;
          let bestD = Infinity;
          kmCentroids.forEach((c, ci) => {
            const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
            if (d < bestD) {
              bestD = d;
              best = ci;
            }
          });
          inertia += bestD;
          return best;
        });
        return inertia;
      }

      function stepKm() {
        if (!kmPoints.length || !kmCentroids.length) return;
        const inertia = assignKm();
        if (!kmInertiaHist.length) kmInertiaHist.push(inertia);

        const sums = kmCentroids.map(() => ({ x: 0, y: 0, n: 0 }));
        kmPoints.forEach((p, idx) => {
          const ci = kmAssignments[idx];
          if (ci >= 0) {
            sums[ci].x += p.x;
            sums[ci].y += p.y;
            sums[ci].n++;
          }
        });

        let moved = 0;
        kmCentroids.forEach((c, ci) => {
          if (sums[ci].n > 0) {
            const nx = sums[ci].x / sums[ci].n;
            const ny = sums[ci].y / sums[ci].n;
            moved += Math.hypot(nx - c.x, ny - c.y);
            c.x = nx;
            c.y = ny;
          }
        });

        kmIter++;
        const nextInertia = assignKm();
        kmInertiaHist.push(nextInertia);
        if (moved < 0.002) kmConverged = true;
        drawKmLab();
      }

      function drawKmLab() {
        const kCanvas = $("#km-canvas");
        if (kCanvas.offsetParent !== null) {
          const { ctx, w, h } = setupHiDPICanvas(kCanvas);
          const C = getThemeColors();
          const palette = [C.c1, C.c2, C.c3, C.c4, C.c5, C.c6];
          ctx.clearRect(0, 0, w, h);

          // Assignment lines (subtle)
          ctx.lineWidth = 1;
          kmPoints.forEach((p, i) => {
            const ci = kmAssignments[i];
            if (ci >= 0 && kmCentroids[ci]) {
              ctx.strokeStyle = palette[ci % palette.length];
              ctx.globalAlpha = 0.2;
              ctx.beginPath();
              ctx.moveTo(p.x * w, p.y * h);
              ctx.lineTo(kmCentroids[ci].x * w, kmCentroids[ci].y * h);
              ctx.stroke();
            }
          });
          ctx.globalAlpha = 1;

          // Points
          kmPoints.forEach((p, i) => {
            const ci = kmAssignments[i];
            ctx.fillStyle = ci >= 0 ? palette[ci % palette.length] : C.muted;
            ctx.beginPath();
            ctx.arc(p.x * w, p.y * h, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = C.card;
            ctx.lineWidth = 1;
            ctx.stroke();
          });

          // Centroids
          kmCentroids.forEach((c, ci) => {
            const cx = c.x * w;
            const cy = c.y * h;
            ctx.fillStyle = palette[ci % palette.length];
            ctx.strokeStyle = C.fg;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(cx, cy, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(cx - 3.5, cy);
            ctx.lineTo(cx + 3.5, cy);
            ctx.moveTo(cx, cy - 3.5);
            ctx.lineTo(cx, cy + 3.5);
            ctx.stroke();
          });
        }

        const latest = kmInertiaHist[kmInertiaHist.length - 1];
        $("#km-inertia-val").textContent = latest !== undefined ? latest.toFixed(2) : "—";
        $("#km-status").textContent = `Iteration ${kmIter} · ${kmConverged ? "Converged" : "Active"}`;

        const iCanvas = $("#km-inertia-canvas");
        if (iCanvas.offsetParent !== null) {
          const { ctx, w, h } = setupHiDPICanvas(iCanvas);
          const C = getThemeColors();
          const pad = { l: 36, r: 12, t: 14, b: 22 };
          const pw = w - pad.l - pad.r;
          const ph = h - pad.t - pad.b;
          ctx.clearRect(0, 0, w, h);

          if (kmInertiaHist.length) {
            const maxI = Math.max(...kmInertiaHist, 0.5) * 1.1;
            const minI = Math.min(...kmInertiaHist, 0) * 0.9;
            const denom = Math.max(maxI - minI, 0.01);
            ctx.strokeStyle = C.primary;
            ctx.lineWidth = 2;
            ctx.beginPath();
            kmInertiaHist.forEach((v, idx) => {
              const x = pad.l + (kmInertiaHist.length === 1 ? 0 : (idx / (kmInertiaHist.length - 1)) * pw);
              const y = pad.t + (1 - (v - minI) / denom) * ph;
              idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            });
            ctx.stroke();

            kmInertiaHist.forEach((v, idx) => {
              const x = pad.l + (kmInertiaHist.length === 1 ? 0 : (idx / (kmInertiaHist.length - 1)) * pw);
              const y = pad.t + (1 - (v - minI) / denom) * ph;
              ctx.fillStyle = C.primary;
              ctx.beginPath();
              ctx.arc(x, y, 3, 0, Math.PI * 2);
              ctx.fill();
            });
          }

          ctx.strokeStyle = C.border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pad.l, pad.t + ph);
          ctx.lineTo(w - pad.r, pad.t + ph);
          ctx.stroke();

          ctx.fillStyle = C.muted;
          ctx.font = "12px ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.fillText("Steps", pad.l + pw / 2, h - 5);
        }

        $("#km-note").innerHTML =
          kmPreset === "rings"
            ? "Notice how K-Means slices <strong>concentric rings</strong> linearly — spherical Voronoi boundaries cannot separate non-convex clusters. Use DBSCAN or Spectral Clustering here."
            : kmPreset === "aniso"
            ? "<strong>Anisotropic strips</strong> challenge isotropic Euclidean distance. Scaling or Gaussian Mixture Models (full covariance) handle elongated variance cleanly."
            : "Click <strong>Step</strong> to alternate assignment and centroid update. Click anywhere inside the plot to drop new points and test sensitivity.";
      }

      /* ------------------------------------------------------------------
       * 9. CASE STUDY MODAL & EVALUATION CHARTS
       * ------------------------------------------------------------------ */
      function drawCaseStudyChart(project) {
        const canvas = $("#cs-eval-canvas");
        if (!canvas || canvas.offsetParent === null) return;
        const chart = project.caseStudy.chart;
        const { ctx, w, h } = setupHiDPICanvas(canvas);
        const C = getThemeColors();
        ctx.clearRect(0, 0, w, h);

        if (chart.type === "bars") {
          if (w < 460) {
            const pad = { l: 14, r: 54, t: 14, b: 14 };
            const pw = w - pad.l - pad.r;
            const ph = h - pad.t - pad.b;
            const maxV = Math.max(...chart.items.map((i) => i.value)) * 1.08;
            const rowH = ph / chart.items.length;

            chart.items.forEach((it, idx) => {
              const topY = pad.t + idx * rowH;
              const bw = (it.value / maxV) * pw;
              ctx.fillStyle = C.fg;
              ctx.font = "12px ui-sans-serif, system-ui, sans-serif";
              ctx.textAlign = "left";
              ctx.fillText(it.label, pad.l, topY + 14);

              ctx.fillStyle = C.muted;
              ctx.font = "12px ui-monospace, monospace";
              ctx.textAlign = "right";
              ctx.fillText(`${it.value}${chart.unit || ""}`, w - pad.r + 40, topY + 14);

              ctx.fillStyle = idx === chart.items.length - 1 || (idx === 0 && chart.unit === " min") ? C.c2 : C.c1;
              ctx.globalAlpha = idx === chart.items.length - 1 ? 0.95 : 0.72;
              ctx.fillRect(pad.l, topY + 21, Math.max(bw, 4), Math.max(rowH - 31, 10));
              ctx.globalAlpha = 1;
            });
            return;
          }

          const pad = { l: 165, r: 58, t: 20, b: 24 };
          const pw = w - pad.l - pad.r;
          const ph = h - pad.t - pad.b;
          const maxV = Math.max(...chart.items.map((i) => i.value)) * 1.12;
          const rowH = ph / chart.items.length;

          chart.items.forEach((it, idx) => {
            const y = pad.t + idx * rowH + rowH * 0.2;
            const bh = rowH * 0.6;
            const bw = (it.value / maxV) * pw;
            ctx.fillStyle = idx === chart.items.length - 1 || (idx === 0 && chart.unit === " min") ? C.c2 : C.c1;
            ctx.globalAlpha = idx === chart.items.length - 1 ? 0.95 : 0.72;
            ctx.fillRect(pad.l, y, bw, bh);
            ctx.globalAlpha = 1;

            ctx.fillStyle = C.fg;
            ctx.font = "12px ui-sans-serif, system-ui, sans-serif";
            ctx.textAlign = "right";
            ctx.fillText(it.label, pad.l - 10, y + bh / 2 + 4);

            ctx.fillStyle = C.muted;
            ctx.font = "12px ui-monospace, monospace";
            ctx.textAlign = "left";
            ctx.fillText(`${it.value}${chart.unit || ""}`, pad.l + bw + 8, y + bh / 2 + 4);
          });
          return;
        }

        const pad = { l: 46, r: 20, t: 24, b: 34 };
        const pw = w - pad.l - pad.r;
        const ph = h - pad.t - pad.b;

        // Horizontal grid
        ctx.strokeStyle = C.border;
        ctx.lineWidth = 1;
        for (let g = 0; g <= 4; g++) {
          const gy = pad.t + (g / 4) * ph;
          ctx.beginPath();
          ctx.moveTo(pad.l, gy);
          ctx.lineTo(w - pad.r, gy);
          ctx.stroke();
        }

        if (chart.type === "forecast") {
          const actual = [42, 48, 65, 86, 78, 59, 52, 61, 74, 92, 84, 63, 49, 44, 54, 72, 89, 80, 62, 50];
          const pred = [44, 50, 62, 82, 76, 61, 54, 58, 71, 88, 81, 64, 51, 46, 52, 69, 85, 78, 60, 52];
          const lo = pred.map((v) => v - 9);
          const hi = pred.map((v) => v + 9);
          const maxY = 110;
          const mx = (i) => pad.l + (i / (actual.length - 1)) * pw;
          const my = (v) => pad.t + (1 - v / maxY) * ph;

          ctx.fillStyle = C.c1;
          ctx.globalAlpha = 0.16;
          ctx.beginPath();
          hi.forEach((v, i) => (i === 0 ? ctx.moveTo(mx(i), my(v)) : ctx.lineTo(mx(i), my(v))));
          for (let i = lo.length - 1; i >= 0; i--) ctx.lineTo(mx(i), my(lo[i]));
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;

          ctx.strokeStyle = C.c1;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          pred.forEach((v, i) => (i === 0 ? ctx.moveTo(mx(i), my(v)) : ctx.lineTo(mx(i), my(v))));
          ctx.stroke();

          ctx.strokeStyle = C.c2;
          ctx.lineWidth = 2;
          ctx.beginPath();
          actual.forEach((v, i) => (i === 0 ? ctx.moveTo(mx(i), my(v)) : ctx.lineTo(mx(i), my(v))));
          ctx.stroke();

          ctx.fillStyle = C.muted;
          ctx.font = "12px ui-monospace, monospace";
          ctx.textAlign = "right";
          ctx.fillText("110 kW", pad.l - 6, pad.t + 6);
          ctx.fillText("0 kW", pad.l - 6, pad.t + ph + 3);
          ctx.textAlign = "center";
          ctx.fillText("Hours (Holdout Window)", pad.l + pw / 2, h - 10);
          ctx.textAlign = "right";
          ctx.fillStyle = C.c2;
          ctx.fillText("Actual", w - pad.r - 68, pad.t + 14);
          ctx.fillStyle = C.c1;
          ctx.fillText("P50 ± Band", w - pad.r, pad.t + 14);
        } else if (chart.type === "uplift") {
          const xVals = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
          const causal = [0, 28, 53, 72, 84, 92, 96, 98, 99, 100, 100];
          const churn = [0, 17, 32, 46, 58, 69, 78, 86, 92, 97, 100];
          const mx = (v) => pad.l + (v / 100) * pw;
          const my = (v) => pad.t + (1 - v / 100) * ph;

          ctx.save();
          ctx.strokeStyle = C.muted;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(mx(0), my(0));
          ctx.lineTo(mx(100), my(100));
          ctx.stroke();
          ctx.restore();

          ctx.strokeStyle = C.c1;
          ctx.lineWidth = 2;
          ctx.beginPath();
          churn.forEach((v, i) => (i === 0 ? ctx.moveTo(mx(xVals[i]), my(v)) : ctx.lineTo(mx(xVals[i]), my(v))));
          ctx.stroke();

          ctx.strokeStyle = C.c2;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          causal.forEach((v, i) => (i === 0 ? ctx.moveTo(mx(xVals[i]), my(v)) : ctx.lineTo(mx(xVals[i]), my(v))));
          ctx.stroke();

          ctx.fillStyle = C.muted;
          ctx.font = "12px ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.fillText("% of Subscribers Targeted", pad.l + pw / 2, h - 10);
          ctx.textAlign = "right";
          ctx.fillStyle = C.c2;
          ctx.fillText("X-Learner Uplift", w - pad.r, pad.t + 14);
          ctx.fillStyle = C.c1;
          ctx.fillText("Churn Model", w - pad.r, pad.t + 30);
        } else if (chart.type === "roc") {
          const base = [[0,0],[0.08,0.42],[0.18,0.68],[0.32,0.82],[0.55,0.92],[1,1]];
          const dens = [[0,0],[0.04,0.58],[0.10,0.79],[0.16,0.90],[0.30,0.96],[0.55,0.99],[1,1]];
          const mx = (v) => pad.l + v * pw;
          const my = (v) => pad.t + (1 - v) * ph;

          ctx.save();
          ctx.strokeStyle = C.muted;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(mx(0), my(0));
          ctx.lineTo(mx(1), my(1));
          ctx.stroke();
          ctx.restore();

          ctx.strokeStyle = C.c3;
          ctx.lineWidth = 2;
          ctx.beginPath();
          base.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(mx(x), my(y)) : ctx.lineTo(mx(x), my(y))));
          ctx.stroke();

          ctx.strokeStyle = C.c1;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          dens.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(mx(x), my(y)) : ctx.lineTo(mx(x), my(y))));
          ctx.stroke();

          ctx.fillStyle = C.muted;
          ctx.font = "12px ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.fillText("False Positive Rate", pad.l + pw / 2, h - 10);
          ctx.textAlign = "right";
          ctx.fillStyle = C.c1;
          ctx.fillText("DenseNet-121 (0.934)", w - pad.r, pad.t + 16);
          ctx.fillStyle = C.c3;
          ctx.fillText("Baseline CNN (0.861)", w - pad.r, pad.t + 32);
        } else {
          // Latency histogram
          const bins = [3, 18, 42, 68, 52, 24, 11, 5, 3, 2, 1];
          const maxB = Math.max(...bins);
          const bw = pw / bins.length;
          bins.forEach((b, i) => {
            const bh = (b / maxB) * ph;
            ctx.fillStyle = i >= 7 ? C.c3 : C.c1;
            ctx.fillRect(pad.l + i * bw + 3, pad.t + ph - bh, bw - 6, bh);
          });
          const p99x = pad.l + 7.5 * bw;
          ctx.strokeStyle = C.error;
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(p99x, pad.t);
          ctx.lineTo(p99x, pad.t + ph);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = C.error;
          ctx.font = "12px ui-monospace, monospace";
          ctx.textAlign = "left";
          ctx.fillText("p99 = 12.1ms", p99x + 6, pad.t + 14);
          ctx.fillStyle = C.muted;
          ctx.textAlign = "center";
          ctx.fillText("Scoring Latency (ms)", pad.l + pw / 2, h - 10);
        }
      }

      function openProjectModal(projectId) {
        const p = PROJECTS.find((x) => x.id === projectId);
        if (!p) return;
        currentProject = p;

        $("#cs-category").textContent = p.category;
        $("#cs-year").textContent = p.year;
        $("#cs-title").textContent = p.title;
        $("#cs-metrics").innerHTML = p.caseStudy.metrics
          .map(
            (m) => `
          <div class="p-3 rounded-md border border-[var(--card-border)] bg-[var(--background)]/50">
            <div class="text-xs text-[var(--muted-foreground)]">${escapeHTML(m.label)}</div>
            <div class="text-base sm:text-lg font-semibold font-mono mt-0.5">${escapeHTML(m.value)}</div>
          </div>`
          )
          .join("");

        $("#cs-pipeline").innerHTML = p.caseStudy.pipeline
          .map(
            (s) => `
          <div class="p-2.5 rounded-md border border-[var(--card-border)] bg-[var(--content)]/50">
            <div class="text-xs font-semibold text-[var(--foreground)]">${escapeHTML(s.step)}</div>
            <div class="text-xs text-[var(--muted-foreground)] mt-0.5 leading-snug">${escapeHTML(s.desc)}</div>
          </div>`
          )
          .join("");

        $("#cs-problem").textContent = p.caseStudy.problem;
        $("#cs-dataset").textContent = p.caseStudy.dataset;
        $("#cs-approach").textContent = p.caseStudy.approach;
        $("#cs-challenges").textContent = p.caseStudy.challenges;

        $("#cs-stack").innerHTML = p.stack
          .map(
            (s) =>
              `<span class="px-2 py-0.5 rounded bg-[var(--content)] border border-[var(--card-border)] text-xs text-[var(--muted-foreground)]">${escapeHTML(s)}</span>`
          )
          .join("");

        $("#cs-links").innerHTML = `<a href="${escapeHTML(p.links.github)}" target="_blank" rel="noopener noreferrer" class="text-[var(--link)] hover:underline">View GitHub Repository ↗</a>`;

        $("#cs-chart-title").textContent = p.caseStudy.chart.title;
        $("#cs-chart-subtitle").textContent = p.caseStudy.chart.subtitle;
        $("#cs-chart-badge").textContent = p.caseStudy.chart.badge;
        $("#cs-chart-takeaway").textContent = p.caseStudy.chart.takeaway;

        $("#cs-code-filename").textContent = p.caseStudy.filename;
        $("#cs-code-content").textContent = p.caseStudy.code;

        setCaseStudyTab("overview");
        $("#case-study-modal").classList.remove("hidden");
        document.body.style.overflow = "hidden";
      }

      function setCaseStudyTab(tab) {
        $$(".cs-tab").forEach((b) => {
          const active = b.dataset.csTab === tab;
          b.className = `cs-tab focus-ring px-3 py-2.5 text-xs font-medium border-b-2 transition-colors ${
            active
              ? "border-[var(--primary)] text-[var(--foreground)]"
              : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          }`;
        });
        $$(".cs-panel").forEach((p) => p.classList.add("hidden"));
        $(`#cs-panel-${tab}`).classList.remove("hidden");
        if (tab === "evaluation" && currentProject) {
          requestAnimationFrame(() => drawCaseStudyChart(currentProject));
        }
      }

      function openArticleModal(articleId) {
        const a = ARTICLES.find((x) => x.id === articleId);
        if (!a) return;
        $("#art-meta").textContent = `${a.tag} · ${a.date} · ${a.readTime}`;
        $("#art-title").textContent = a.title;
        $("#art-content").innerHTML = `
          ${a.body.map((para) => `<p class="text-[var(--foreground)]/90">${escapeHTML(para)}</p>`).join("")}
          <div class="px-4 py-3 rounded-md border border-[var(--border)] bg-[var(--content)]/60 font-mono text-xs text-[var(--foreground)] text-center">${escapeHTML(a.formula)}</div>
          <pre class="code-block p-4 rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--code-foreground)] overflow-x-auto">${escapeHTML(a.code)}</pre>`;
        $("#article-modal").classList.remove("hidden");
        document.body.style.overflow = "hidden";
      }

      function closeAllOverlays() {
        ["#case-study-modal", "#article-modal", "#resume-modal", "#customize-drawer", "#palette-modal"].forEach(
          (id) => $(id).classList.add("hidden")
        );
        document.body.style.overflow = "";
      }

      /* ------------------------------------------------------------------
       * 10. CUSTOMIZER & COMMAND PALETTE
       * ------------------------------------------------------------------ */
      function openCustomizer() {
        const form = $("#customize-form");
        Object.keys(DEFAULT_PROFILE).forEach((k) => {
          if (form.elements[k]) form.elements[k].value = profile[k] || "";
        });
        $("#customize-drawer").classList.remove("hidden");
        document.body.style.overflow = "hidden";
      }

      function exportConfigJSON() {
        const blob = new Blob([JSON.stringify({ profile, projects: PROJECTS.map((p) => p.title) }, null, 2)], {
          type: "application/json"
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${profile.name.toLowerCase().replace(/\s+/g, "-")}-portfolio-config.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast("Exported portfolio config JSON");
      }

      function getPaletteActions() {
        const actions = [
          { group: "Navigate", label: "Projects & Case Studies", run: () => (location.hash = "#projects") },
          { group: "Navigate", label: "Live ML Lab", run: () => (location.hash = "#ml-lab") },
          { group: "Navigate", label: "Skills & Coursework", run: () => (location.hash = "#skills") },
          { group: "Navigate", label: "Experience Timeline", run: () => (location.hash = "#experience") },
          { group: "Navigate", label: "Contact", run: () => (location.hash = "#contact") },
          { group: "Actions", label: "Open Resume / Print PDF", run: () => { $("#resume-modal").classList.remove("hidden"); document.body.style.overflow = "hidden"; } },
          { group: "Actions", label: "Customize Portfolio Info", run: openCustomizer },
          { group: "Actions", label: "Edit Portfolio on GitHub ↗", run: () => window.open("https://github.com/Krish-W4U/krish-github.io/edit/main/data/portfolio.json", "_blank", "noopener,noreferrer") },
          { group: "Actions", label: `Copy Email (${profile.email})`, run: () => copyText(profile.email, "Email copied to clipboard") },
          { group: "ML Lab", label: "Launch ROC & Threshold Explorer", run: () => { switchLabTab("roc"); location.hash = "#ml-lab"; } },
          { group: "ML Lab", label: "Launch Bias–Variance Regression", run: () => { switchLabTab("biasvar"); location.hash = "#ml-lab"; } },
          { group: "ML Lab", label: "Launch K-Means Stepper", run: () => { switchLabTab("kmeans"); location.hash = "#ml-lab"; } }
        ];
        PROJECTS.forEach((p) => {
          actions.push({ group: "Projects", label: p.title, run: () => openProjectModal(p.id) });
        });
        ARTICLES.forEach((a) => {
          actions.push({ group: "Writing", label: a.title, run: () => openArticleModal(a.id) });
        });
        return actions;
      }

      let paletteFiltered = [];
      function renderPalette(query = "") {
        const q = query.trim().toLowerCase();
        paletteFiltered = getPaletteActions().filter(
          (a) => !q || a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)
        );
        const container = $("#palette-results");
        if (!paletteFiltered.length) {
          container.innerHTML = `<p class="px-3 py-6 text-center text-[var(--muted-foreground)]">No matching actions.</p>`;
          return;
        }
        container.innerHTML = paletteFiltered
          .map(
            (a, idx) => `
          <button type="button" data-palette-idx="${idx}" class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md text-left hover:bg-[var(--content)] text-[var(--foreground)] transition-colors">
            <span class="truncate font-medium">${escapeHTML(a.label)}</span>
            <span class="text-xs text-[var(--muted-foreground)] shrink-0">${escapeHTML(a.group)}</span>
          </button>`
          )
          .join("");
      }

      function switchLabTab(tab) {
        $$(".lab-tab").forEach((b) => {
          const active = b.dataset.labTab === tab;
          b.setAttribute("aria-selected", String(active));
          b.className = `lab-tab focus-ring px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors ${
            active
              ? "border-[var(--primary)] text-[var(--foreground)]"
              : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          }`;
        });
        $$(".lab-panel").forEach((p) => p.classList.add("hidden"));
        $(`#lab-panel-${tab}`).classList.remove("hidden");
        requestAnimationFrame(() => {
          if (tab === "roc") updateRocLab();
          if (tab === "biasvar") updateBvLab();
          if (tab === "kmeans") drawKmLab();
        });
      }

      /* ------------------------------------------------------------------
       * 11. EVENT WIRING
       * ------------------------------------------------------------------ */
      function wireEvents() {
        // Mobile menu toggle
        $("#mobile-menu-btn").addEventListener("click", () => {
          const nav = $("#mobile-nav");
          const open = nav.classList.toggle("hidden") === false;
          $("#mobile-menu-btn").setAttribute("aria-expanded", String(open));
        });
        $$(".mobile-nav-link").forEach((a) =>
          a.addEventListener("click", () => $("#mobile-nav").classList.add("hidden"))
        );

        // Hero mode toggles & hover residual inspector
        $$(".hero-mode-btn").forEach((btn) =>
          btn.addEventListener("click", () => {
            heroMode = btn.dataset.heroMode;
            $$(".hero-mode-btn").forEach((b) => {
              const active = b === btn;
              b.className = `hero-mode-btn focus-ring px-2 py-1 rounded text-xs font-medium ${
                active
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "bg-[var(--content)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`;
            });
            drawHeroCanvas();
          })
        );

        const heroCanvas = $("#hero-fit-canvas");
        heroCanvas.addEventListener("mousemove", (e) => {
          const rect = heroCanvas.getBoundingClientRect();
          const mx = e.clientX - rect.left;
          const my = e.clientY - rect.top;
          const pad = { l: 30, r: 16, t: 18, b: 26 };
          const pw = rect.width - pad.l - pad.r;
          const ph = rect.height - pad.t - pad.b;
          let best = -1, bestDist = 20;
          heroPts.forEach((p, idx) => {
            const px = pad.l + ((p.x + 1.05) / 2.1) * pw;
            const py = pad.t + ((1.25 - p.y) / 2.5) * ph;
            const d = Math.hypot(mx - px, my - py);
            if (d < bestDist) { bestDist = d; best = idx; }
          });
          if (best !== heroHoverIdx) { heroHoverIdx = best; drawHeroCanvas(); }
        });
        heroCanvas.addEventListener("mouseleave", () => {
          if (heroHoverIdx !== -1) { heroHoverIdx = -1; drawHeroCanvas(); }
        });

        // Copy email buttons
        $("#copy-email-hero").addEventListener("click", () => {
          copyText(profile.email, "Email copied to clipboard");
          const lbl = $("#hero-email-label");
          lbl.textContent = "Copied!";
          setTimeout(() => (lbl.textContent = "Copy Email"), 1800);
        });
        $("#copy-email-contact").addEventListener("click", () => copyText(profile.email, "Email copied to clipboard"));

        // Project filters, search, sort
        $("#project-filters").addEventListener("click", (e) => {
          const btn = e.target.closest("[data-cat]");
          if (!btn) return;
          activeCategory = btn.dataset.cat;
          renderProjectFilters();
          renderProjects();
        });
        $("#project-search").addEventListener("input", (e) => {
          activeSearch = e.target.value;
          renderProjects();
        });
        $("#project-sort").addEventListener("change", (e) => {
          activeSort = e.target.value;
          renderProjects();
        });
        $("#clear-skill-filter").addEventListener("click", () => {
          activeSkillFilter = "";
          renderProjects();
        });
        $("#reset-projects-btn").addEventListener("click", () => {
          activeCategory = "All";
          activeSkillFilter = "";
          activeSearch = "";
          $("#project-search").value = "";
          renderProjectFilters();
          renderProjects();
        });

        // Delegate project & article opens
        document.addEventListener("click", (e) => {
          const pBtn = e.target.closest("[data-open-project]");
          if (pBtn) openProjectModal(pBtn.dataset.openProject);

          const aBtn = e.target.closest("[data-open-article]");
          if (aBtn) openArticleModal(aBtn.dataset.openArticle);

          const sBtn = e.target.closest("[data-skill-filter]");
          if (sBtn) {
            activeSkillFilter = sBtn.dataset.skillFilter;
            activeCategory = "All";
            renderProjectFilters();
            renderProjects();
            $("#projects").scrollIntoView({ behavior: "smooth" });
            showToast(`Filtered projects by ${activeSkillFilter}`);
          }

          const expBtn = e.target.closest("[data-toggle-exp]");
          if (expBtn) {
            const box = expBtn.parentElement.querySelector(".exp-details");
            const hidden = box.classList.toggle("hidden");
            expBtn.textContent = hidden ? "Show highlights" : "Hide details";
          }
        });

        // Case study modal controls
        $$(".cs-tab").forEach((b) => b.addEventListener("click", () => setCaseStudyTab(b.dataset.csTab)));
        $("#cs-close-btn").addEventListener("click", closeAllOverlays);
        $("#cs-copy-code-btn").addEventListener("click", () =>
          copyText($("#cs-code-content").textContent, "Python snippet copied")
        );

        // Article modal
        $("#art-close-btn").addEventListener("click", closeAllOverlays);

        // Resume modal
        const openResume = () => {
          renderResume();
          $("#resume-modal").classList.remove("hidden");
          document.body.style.overflow = "hidden";
        };
        $("#open-resume-btn").addEventListener("click", openResume);
        $("#contact-open-resume").addEventListener("click", openResume);
        $("#resume-close-btn").addEventListener("click", closeAllOverlays);
        $("#print-resume-btn").addEventListener("click", () => window.print());

        // Customizer drawer
        $("#open-customize-btn").addEventListener("click", openCustomizer);
        $("#footer-customize-btn").addEventListener("click", openCustomizer);
        $("#customize-close-btn").addEventListener("click", closeAllOverlays);
        $("#customize-save-btn").addEventListener("click", () => {
          const fd = new FormData($("#customize-form"));
          const next = {};
          for (const [k, v] of fd.entries()) next[k] = String(v).trim() || DEFAULT_PROFILE[k];
          saveProfile(next);
          closeAllOverlays();
          showToast("Portfolio updated live");
        });
        $("#customize-reset-btn").addEventListener("click", () => {
          saveProfile(DEFAULT_PROFILE);
          openCustomizer();
          showToast("Reset to default template");
        });
        $("#customize-export-btn").addEventListener("click", exportConfigJSON);
        $("#contact-export-json").addEventListener("click", exportConfigJSON);

        // Command palette
        const openPalette = () => {
          renderPalette("");
          $("#palette-input").value = "";
          $("#palette-modal").classList.remove("hidden");
          document.body.style.overflow = "hidden";
          setTimeout(() => $("#palette-input").focus(), 40);
        };
        $("#open-palette-btn").addEventListener("click", openPalette);
        $("#palette-input").addEventListener("input", (e) => renderPalette(e.target.value));
        $("#palette-results").addEventListener("click", (e) => {
          const btn = e.target.closest("[data-palette-idx]");
          if (!btn) return;
          const act = paletteFiltered[Number(btn.dataset.paletteIdx)];
          closeAllOverlays();
          if (act) act.run();
        });

        // Backdrop clicks & Escape
        ["#case-study-modal", "#article-modal", "#resume-modal", "#customize-drawer", "#palette-modal"].forEach((id) => {
          $(id).addEventListener("click", (e) => {
            if (e.target === $(id)) closeAllOverlays();
          });
        });
        document.addEventListener("keydown", (e) => {
          if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            if ($("#palette-modal").classList.contains("hidden")) openPalette();
            else closeAllOverlays();
          } else if (e.key === "Escape") {
            closeAllOverlays();
          }
        });

        // ML Lab tabs
        $$(".lab-tab").forEach((b) => b.addEventListener("click", () => switchLabTab(b.dataset.labTab)));

        // ROC lab events
        $$(".roc-preset-btn").forEach((btn) =>
          btn.addEventListener("click", () => {
            rocPreset = btn.dataset.rocPreset;
            rocCache = buildRocData(rocPreset);
            $$(".roc-preset-btn").forEach((b) => {
              const active = b === btn;
              b.className = `roc-preset-btn focus-ring px-2.5 py-1 rounded text-xs font-medium ${
                active
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "bg-[var(--content)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`;
            });
            updateRocLab();
          })
        );
        $("#roc-threshold").addEventListener("input", updateRocLab);

        // Bias-Variance lab events
        $("#bv-degree").addEventListener("input", updateBvLab);
        $("#bv-noise").addEventListener("input", () => { buildBvData(); updateBvLab(); });
        $("#bv-n").addEventListener("input", () => { buildBvData(); updateBvLab(); });
        $("#bv-resample-btn").addEventListener("click", () => {
          bvSeed += 13;
          buildBvData();
          updateBvLab();
        });

        // K-Means lab events
        $$(".km-preset-btn").forEach((btn) =>
          btn.addEventListener("click", () => {
            kmPreset = btn.dataset.kmPreset;
            $$(".km-preset-btn").forEach((b) => {
              const active = b === btn;
              b.className = `km-preset-btn focus-ring px-2.5 py-1 rounded text-xs font-medium ${
                active
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "bg-[var(--content)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`;
            });
            kmPoints = generateKmPoints(kmPreset);
            initKmCentroids();
          })
        );
        $("#km-k").addEventListener("change", initKmCentroids);
        $("#km-step-btn").addEventListener("click", stepKm);
        $("#km-run-btn").addEventListener("click", () => {
          let guard = 0;
          while (!kmConverged && guard++ < 20) stepKm();
        });
        $("#km-reset-btn").addEventListener("click", initKmCentroids);
        $("#km-clear-btn").addEventListener("click", () => {
          kmPoints = [];
          kmAssignments = [];
          kmInertiaHist = [];
          kmIter = 0;
          kmConverged = false;
          drawKmLab();
        });
        $("#km-canvas").addEventListener("click", (e) => {
          const rect = e.target.getBoundingClientRect();
          const x = Math.max(0.03, Math.min(0.97, (e.clientX - rect.left) / rect.width));
          const y = Math.max(0.03, Math.min(0.97, (e.clientY - rect.top) / rect.height));
          kmPoints.push({ x, y });
          kmConverged = false;
          assignKm();
          drawKmLab();
        });

        // Contact form
        $$(".cf-topic-btn").forEach((btn) =>
          btn.addEventListener("click", () => {
            selectedTopic = btn.dataset.topic;
            $$(".cf-topic-btn").forEach((b) => {
              const active = b === btn;
              b.className = `cf-topic-btn focus-ring px-3 py-1.5 rounded-md border text-xs font-medium ${
                active
                  ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`;
            });
          })
        );

        const buildDraft = () => {
          const n = $("#cf-name").value.trim();
          const em = $("#cf-email").value.trim();
          const msg = $("#cf-message").value.trim();
          const err = $("#cf-error");
          if (!n || !em || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) || msg.length < 10) {
            err.textContent = "Please provide your name, a valid email address, and a message (at least 10 characters).";
            err.classList.remove("hidden");
            return null;
          }
          err.classList.add("hidden");
          return {
            subject: `[${selectedTopic}] Hello ${profile.name.split(" ")[0]} — from ${n}`,
            body: `Hi ${profile.name.split(" ")[0]},\n\n${msg}\n\nBest,\n${n}\n${em}`
          };
        };

        $("#cf-copy-draft").addEventListener("click", () => {
          const d = buildDraft();
          if (d) copyText(`To: ${profile.email}\nSubject: ${d.subject}\n\n${d.body}`, "Formatted message copied");
        });

        $("#contact-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const d = buildDraft();
          if (!d) return;
          const mailto = `mailto:${encodeURIComponent(profile.email)}?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(d.body)}`;
          window.open(mailto, "_blank");
          showToast("Opening email composer…");
        });

        // Redraw canvases on resize & live theme switch
        let resizeTimer;
        window.addEventListener("resize", () => {
          clearTimeout(resizeTimer);
          resizeTimer = setTimeout(() => {
            drawHeroCanvas();
            updateRocLab();
            updateBvLab();
            drawKmLab();
            if (currentProject && !$("#case-study-modal").classList.contains("hidden")) {
              drawCaseStudyChart(currentProject);
            }
          }, 80);
        });

        window.addEventListener("themechange", () => {
          drawHeroCanvas();
          updateRocLab();
          updateBvLab();
          drawKmLab();
          if (currentProject && !$("#case-study-modal").classList.contains("hidden")) {
            drawCaseStudyChart(currentProject);
          }
        });
      }



  async function loadPortfolioData() {
    try {
      const res = await fetch("./data/portfolio.json?v=" + Date.now(), { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      DEFAULT_PROFILE = data.profile || {};
      PROJECTS = data.projects || [];
      SKILLS = data.skills || [];
      COURSEWORK = data.coursework || [];
      CERTS = data.certs || [];
      EXPERIENCE = data.experience || [];
      ARTICLES = data.articles || [];
      return true;
    } catch (err) {
      const main = document.getElementById("main-content");
      if (main) {
        main.innerHTML = `
          <div class="max-w-lg mx-auto my-20 p-6 rounded-lg border border-[var(--border)] bg-[var(--card)] space-y-3 text-sm">
            <h1 class="text-lg font-semibold">Open with Live Server in VS Code</h1>
            <p class="text-[var(--muted-foreground)] leading-relaxed">
              Your content now lives in <code>data/portfolio.json</code>. Browsers block loading local JSON files over <code>file://</code> directly.
            </p>
            <ol class="list-decimal pl-5 space-y-1 text-xs text-[var(--muted-foreground)]">
              <li>In VS Code, install the <strong>Live Server</strong> extension.</li>
              <li>Right-click <code>index.html</code> and choose <strong>Open with Live Server</strong>.</li>
            </ol>
            <p class="text-xs text-[var(--muted-foreground)] pt-1">Details: <code>${String(err.message || err)}</code></p>
          </div>`;
      }
      return false;
    }
  }

  async function startApp() {
    const ok = await loadPortfolioData();
    if (!ok) return;
    profile = loadProfile();
      /* ------------------------------------------------------------------
       * 12. INIT
       * ------------------------------------------------------------------ */
      renderProfile();
      renderProjectFilters();
      renderProjects();
      renderSkills();
      renderExperience();
      renderArticles();
      renderResume();

      kmPoints = generateKmPoints("blobs");
      initKmCentroids();
      buildBvData();
      wireEvents();

      const syncThemeIcons = () => {
        const isLight = document.documentElement.classList.contains("light");
        const sun = $("#theme-icon-sun");
        const moon = $("#theme-icon-moon");
        if (sun && moon) {
          sun.classList.toggle("hidden", !isLight);
          moon.classList.toggle("hidden", isLight);
        }
      };
      const themeToggleBtn = $("#theme-toggle-btn");
      if (themeToggleBtn) {
        syncThemeIcons();
        themeToggleBtn.addEventListener("click", () => {
          const isLight = document.documentElement.classList.toggle("light");
          try { localStorage.setItem("ds_portfolio_theme", isLight ? "light" : "dark"); } catch {}
          syncThemeIcons();
          window.dispatchEvent(new Event("themechange"));
        });
      }


      requestAnimationFrame(() => {
        drawHeroCanvas();
        updateRocLab();
      });
    
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startApp);
  } else {
    startApp();
  }
})();
