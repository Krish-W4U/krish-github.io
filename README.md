# Krish Armurwar — Data Science Portfolio

Live site: **https://krish-w4u.github.io/krish-github.io/**

An interactive, modular portfolio designed so you can edit your details inside **`data/portfolio.json`** from VS Code and push straight to GitHub Pages — no digging through giant HTML files.

## Folder Structure

```text
krish-github.io/
├── index.html          # Page layout & structure
├── styles.css          # Light/dark theme colors & print resume styles
├── app.js              # Interactive UI, charts, ML Labs, modals
├── data/
│   └── portfolio.json  # 👈 Edit ONLY this file to update content!
├── publish.bat         # Windows: double-click to validate & push live
├── publish.sh          # Mac/Linux: run ./publish.sh to validate & push live
├── .nojekyll           # Disables Jekyll on GitHub Pages
└── README.md
```

## Edit in VS Code → Update Live Automatically

### One-time setup
```bash
git clone https://github.com/Krish-W4U/krish-github.io.git
code krish-github.io
```

### Every time you want to make a change
1. Open **`data/portfolio.json`** in VS Code and edit your profile, projects, skills, coursework, certs, experience, or articles.
2. **Preview locally:** Right-click `index.html` → **Open with Live Server** (install the *Live Server* extension in VS Code).
3. **Publish live** (choose either):
   - **Double-click `publish.bat`** (Windows) or run **`./publish.sh`** (Mac/Linux) — validates JSON, commits, and pushes automatically.
   - Or click the **Source Control** icon in VS Code → type a message → **Commit** → **Sync Changes**.
4. GitHub Pages automatically rebuilds your live site in ~30–60 seconds.
