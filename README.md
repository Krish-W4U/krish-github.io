# krishbuild — Krish Armurwar | Data Science Portfolio

Live URLs:
- **Vercel:** https://krishbuild.vercel.app
- **GitHub Pages:** https://krish-w4u.github.io/krish-github.io/

A fast, zero-dependency Data Science portfolio showcasing my verified GitHub repositories, real evaluation plots, interactive ML Lab walkthroughs, and printable ATS-friendly resume.

## Featured Projects

1. **[Urban EV Charging Demand Forecasting](https://github.com/Krish-W4U/ev-demand-forecast)** — LightGBM 1-hour-ahead forecasting on the UrbanEV benchmark (CC0-1.0), reducing MAPE from `10.45%` to `5.25%` (`−49.8%`).
2. **[Customer Churn Prediction (Telco)](https://github.com/Krish-W4U/customer-churn-prediction)** — Leak-free scikit-learn pipeline comparing Logistic Regression, Random Forest, and LightGBM (`0.843` ROC-AUC, `0.664` PR-AUC) on the IBM Telco dataset.
3. **[Mule Hunter — AML Detection Architecture](https://github.com/Krish-W4U/Mule-Hunter)** — Interactive web showcase exploring graph intelligence and behavioral profiling for money-mule detection inspired by RBI's MuleHunter.ai.

## Structure

```text
krish-github.io/
├── index.html          # Semantic HTML5 layout
├── styles.css          # Editorial light/dark Vanilla CSS design system
├── app.js              # Interactive gallery modal, ML Lab, filters, resume
├── data/
│   └── portfolio.json  # Edit content, projects, skills, and notes here
├── assets/
│   ├── favicon.svg
│   └── projects/       # Real Matplotlib charts from GitHub repos + graph visual
├── vercel.json         # Clean URLs and cache headers for Vercel
└── .nojekyll           # Disables Jekyll on GitHub Pages
```
