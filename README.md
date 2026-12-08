<div align="center">

<a href="https://pubgsiam.shop/" target="_blank">
  <img src="docs/images/github-banner.png" alt="PUBG SIAM Full-Stack E-Commerce Platform" width="100%" />
</a>

# PUBG SIAM — Full-Stack Digital Marketplace & Automation Platform

**Production E-Commerce Web App for Gaming Accounts (`PUBG PC • Steam`)**  
Built with **React 19**, **Node.js 20 Serverless Functions**, **Firebase Firestore**, **Automated Git Data API Sync**, and **Meta Graph API**.

[![Live Production](https://img.shields.io/badge/Live_Demo-pubgsiam.shop-10b981?style=for-the-badge&logo=netlify&logoColor=white)](https://pubgsiam.shop/)
[![React](https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Netlify Functions](https://img.shields.io/badge/Netlify-Functions_%26_Cron-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://www.netlify.com/)

[View Live Storefront](https://pubgsiam.shop/) · [Features](#-key-features) · [Architecture](#-system-architecture) · [Project Structure](#-project-structure) · [Local Setup](#-local-development)

</div>

---

## ✨ Overview

**PUBG SIAM** (`sima-shop`) is a full-stack, multi-currency digital account marketplace deployed in live production at **[pubgsiam.shop](https://pubgsiam.shop/)**. It handles **13,000+ dynamic catalog listings**, real-time filtering, automated cloud stock synchronization from upstream suppliers via GitHub Git Data API, live Meta Graph API review & reaction synchronization, PromptPay QR checkout, and a comprehensive Admin Dashboard.

<div align="center">
  <img src="docs/images/responsive-showcase.png" alt="Desktop and Mobile Responsive Showcase" width="92%" />
</div>

---

## 🚀 Key Features

### 🛒 Customer Storefront & Catalog Engine
- **High-Scale Inventory & Smart Filters:** Fast search, multi-select weapon/skin tag filters, tier/rank classification, and price range filtering across **13,000+ listings**.
- **Multi-Currency & Localization:** Real-time currency switcher supporting **THB (`฿`)**, **VND (`₫`)**, and **CNY (`¥`)**, alongside **Thai / English** UI localization (`TH` / `EN`).
- **Automated Markup & Pricing Engine:** Configurable flat or tiered markup rules calculated cleanly in real time.
- **Responsive Desktop & Mobile UX:** Adaptive layout with mobile bottom navigation, escrow/warranty documentation modal, and TeamSpeak 3 community hub (`#community`).

### 💳 Checkout & Verification
- **PromptPay QR & Order Workflow:** Structured checkout flow with transfer instructions, order tracking, and escrow verification notices.
- **Hybrid Facebook Social Proof (`#reviews`):**
  - Hourly **Netlify Scheduled Cron** (`sync-fb-reviews-cron`) + on-demand `/api/fb-reviews` resolving `page_story_id` via Meta Graph API for live reaction & comment counts.
  - Persistent `fbCommentId` merge engine plus a **1-click Chrome Bookmarklet** & copy-paste review importer modal for verified names.

### ⚙️ 24/7 Cloud Automation & Admin Dashboard
- **Autonomous Stock Pipeline:** `sync-china-stock-cron` (every 6 hours) triggers `sync-china-stock-background` (`netlify/functions`), aggregating supplier listings and pushing incremental JSON updates directly to GitHub via the **GitHub Git Data API** — triggering zero-touch production rebuilds.
- **Real-Time Admin Dashboard:**
  - Manage inventory, orders, and featured items synced with **Firebase Firestore** (`store_settings/global`).
  - Configure exchange rates, tiered markup rules, live stock sync logs, Facebook post links, and inline review controls.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
  User["Browser / Mobile Client"] -->|HTTPS| CDN["Netlify Edge CDN (React 19 SPA)"]
  CDN -->|/api/*| Functions["Netlify Serverless Functions (Node 20)"]
  CDN -->|Settings & Orders| Firestore["Firebase Firestore"]

  CronStock["Scheduled Cron (0 */6 * * *)"] --> BgSync["Background Stock Sync"]
  BgSync -->|Git Data API Commit| GitHub["GitHub Repository (sima-shop)"]
  GitHub -->|Auto Deploy| CDN

  CronFB["Scheduled Cron (0 * * * *)"] --> FBCore["fbReviewsCore.js"]
  Functions --> FBCore
  FBCore -->|Graph API v21.0| Meta["Meta Graph API"]
  FBCore -->|PATCH Storefront Reviews| Firestore
```

---

## 📁 Project Structure

```text
sima-shop/
├── new-react-app/                  # React 19 + Tailwind CSS frontend application
│   ├── public/                     # Static assets, catalog JSON shards, images
│   └── src/
│       ├── components/             # Storefront, modals, reviews, community, admin UI
│       ├── data/                   # Default store settings & catalog structures
│       ├── services/               # Firebase Firestore & China stock sync services
│       └── utils/                  # Currency formatting & Facebook review parser
├── netlify/functions/              # Netlify Functions & Scheduled Crons
│   ├── china-live-arrivals.mjs     # Real-time upstream catalog arrivals endpoint
│   ├── china-details.mjs           # On-demand item skin & account detail fetcher
│   ├── fb-reviews.mjs              # Live Facebook post comments & reactions endpoint
│   ├── sync-china-stock-cron.mjs   # 6-hour scheduled trigger
│   ├── sync-china-stock-background.mjs # Git Data API automated stock committer
│   └── sync-fb-reviews-cron.mjs    # Hourly Facebook reviews sync cron
├── api/                            # Shared Node serverless handlers
├── scripts/                        # Core sync engines & data sanitization scripts
│   ├── chinaStockCore.js
│   └── fbReviewsCore.js
├── docs/images/                    # Showcase graphics for documentation
└── netlify.toml                    # Build, caching headers, and SPA rewrite rules
```

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Tailwind CSS, Responsive UI/UX, React Portals |
| **Backend & Serverless** | Node.js 20, Netlify Functions, Background Functions, Scheduled Crons |
| **Database & Persistence** | Google Firebase Firestore (`store_settings`, orders, accounts), `localStorage` |
| **Integrations** | Meta Graph API (`v21.0`), GitHub Git Data API, PromptPay QR |
| **Hosting & CI/CD** | Netlify Continuous Deployment + Edge Cache Headers |

---

## 💻 Local Development

### Prerequisites
- **Node.js 20+** and **npm**
- Netlify CLI (`npm i -g netlify-cli`) if running serverless functions locally

### Setup & Run
```bash
# 1. Install frontend dependencies
npm install --prefix new-react-app

# 2. Start React development server
npm start --prefix new-react-app

# 3. Create optimized production build (strict CI lint check)
CI=true npm run build --prefix new-react-app
```

### Environment Variables (Netlify / Serverless)
| Variable | Purpose |
| :--- | :--- |
| `FB_PAGE_ACCESS_TOKEN` | Long-lived Meta Page Access Token for `/api/fb-reviews` and hourly review sync cron |
| `GITHUB_TOKEN` | Fine-grained GitHub token used by `sync-china-stock-background` to commit catalog updates |

---

<div align="center">

Developed & Maintained by **[FreedyZ (@dangerinw)](https://github.com/dangerinw)**

</div>
