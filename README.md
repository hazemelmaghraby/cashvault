# 💰 CashVault

> A modern, multi-platform personal finance application built to help users track, organize, and understand their money.

![CashVault](https://img.shields.io/badge/CashVault-Personal%20Finance-amber)
![Version](https://img.shields.io/badge/Version-0.6.0-blue)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?logo=vite)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.x-06B6D4?logo=tailwindcss)
![Electron](https://img.shields.io/badge/Electron-45-47848F?logo=electron&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?logo=firebase&logoColor=black)
![Release](https://img.shields.io/badge/Release-Closed%20Beta-orange)
[![Docs](https://img.shields.io/badge/Docs-DeepWiki-4B5563)](https://deepwiki.com/hazemelmaghraby/cashvault/1.2-application-entry-routing-and-providers)

**CashVault is currently in a closed beta. Registration is invitation-only.**

📖 **Full Documentation:** [CashVault DeepWiki](https://deepwiki.com/hazemelmaghraby/cashvault/1.2-application-entry-routing-and-providers)

---

## 📌 Overview

CashVault is a personal finance management application designed around a simple idea:

> **Give users a clear, structured, and reliable view of their money.**

It provides a centralized place to manage financial wallets, record income and expenses, transfer money between wallets, organize transactions, and review financial activity through dashboards and reports.

CashVault runs across multiple platforms from a shared React + TypeScript codebase:

- **Web** — access CashVault through a browser.
- **Android** — a native Android application powered by Capacitor (with home screen widget support).
- **Windows** — a desktop application built with Electron, packaged as an NSIS installer (`CashVault Setup 0.6.0.exe`) with automatic updates via GitHub Releases.

The project focuses on clean and responsive interfaces, reusable React components, consistent financial operations, user-specific data, and an extensible application architecture.

CashVault uses a dark, minimalist visual identity built around deep dark surfaces, subtle gradients, glass-like surfaces, and a structured information hierarchy.

---

## ✨ Features

### 🔐 Authentication & Access

CashVault uses Firebase Authentication to manage user authentication and protected access.

Users can:

- Sign in to their account.
- Access financial data associated with their account.
- Use protected application routes.
- Receive appropriate authentication and authorization states.

CashVault is currently operating as an **invitation-only closed beta**. New users cannot freely register without a valid invitation.

### 🎟️ Invitation-Only Closed Beta

Access to the current beta release is controlled through an invitation system.

The invitation workflow includes:

- Invitation code generation and management.
- Invitation code redemption.
- Controlled registration through valid invitations.
- Permission-based invitation management.
- Administrative controls for managing invitations.

The application uses role-aware permissions to restrict administrative actions. Invitation management is available only to authorized roles.

### 💳 Wallet Management

Wallets represent the different places where a user's money is stored (cash, bank accounts, debit cards, savings accounts, etc.).

Wallet functionality includes:

- Creating, viewing, updating, and deleting wallets.
- Input validation and confirmation before destructive operations.
- Persistent wallet data.
- Automatic balance management.

Each wallet maintains its own balance and can be associated with multiple transactions.

### 💸 Transaction Management

Transactions are at the center of CashVault. The application supports three primary transaction types:

- **Income** — Money entering a wallet (`Salary → Bank Account`).
- **Expense** — Money leaving a wallet (`Bank Account → Food`).
- **Transfer** — Money moving between two wallets (`Checking Account → Savings Account`), updating both balances via Firestore transactions rather than counting as an external gain or loss.

A transaction can include: ID, title, description, type, amount, currency, category, source/destination wallet, date, status, balance before/after, receipt information, and creation/update timestamps.

### 📴 Offline Support

CashVault caches the app shell and previously loaded Firestore data. New income, expense, and transfer transactions can be recorded offline; they are stored locally, shown with a sync status, and submitted when connectivity returns. Wallet balances include pending entries, and Firestore revalidates them during sync. Transactions rejected during sync are marked with the reason and can be discarded.

Administration actions, manual edits to existing wallet balances, clearing transactions or balances, wallet deletion, and transaction-group management require an internet connection. New transactions may still be queued for an existing group. Editing or deleting an already-synced transaction also requires connectivity.

### 🗂️ Grouped Transactions

CashVault supports grouped transactions to keep larger transaction histories organized and easier to navigate.

### 📝 Drafts

Save unfinished transaction entries as drafts and return to complete them later without cluttering completed transaction records.

### 🔄 Wallet Balance Updates

CashVault updates wallet balances automatically when transactions are processed:

- **Income:** `New Balance = Previous Balance + Amount`
- **Expense:** `New Balance = Previous Balance - Amount`
- **Transfer:** Deducts from the source wallet and adds to the destination wallet atomically using Firestore transactions.

### 🏷️ Categories

Organize transactions using categories such as Food, Transportation, Bills, Entertainment, Shopping, and Salary for filtering and spending analysis.

### 📊 Dashboard

High-level overview of financial activity including financial totals, recent transactions, wallet summaries, and interactive Recharts visualizations.

### 🔎 Transaction Search, Filtering & Sorting

Search transactions and filter by wallet, category, and type (`All Types`, `Income`, `Expense`, `Transfer`). Sort by newest, oldest, highest amount, or lowest amount.

### 🔍 Transaction Details & Receipts

Each transaction card includes a **More Details** view displaying full metadata, balance before/after, timestamps, transaction ID, and attached receipts when available.

### 📑 Reports

Review financial activity across daily, weekly, monthly, and custom periods with category spending analysis, financial statistics, and **PDF report generation** (`jspdf` / `jspdf-autotable` / `html2canvas-pro`) and printing (`react-to-print`).

---

## 📦 Supported Platforms

| Platform | Technology | Distribution |
|---|---|---|
| Web | React 19 + Vite 8 | Browser |
| Android | Capacitor 8 | Android application (`.apk`) |
| Windows | Electron 45 + `electron-builder` | NSIS installer (`CashVault Setup 0.6.0.exe`) with auto-updates |

### 🖥️ Windows Desktop Highlights (`v0.6.0`)

- **Custom Installer (`NSIS`)** — Supports custom installation directory, desktop shortcut, and Start Menu shortcut.
- **Clean Desktop Window** — Default Electron menu bar hidden/removed (`autoHideMenuBar: true` + `removeMenu()`).
- **Custom Branding** — CashVault icon across the window, taskbar, installer, and native notifications.
- **Native Windows Notifications** — Integrated via Electron's `Notification` API and IPC handlers (`desktop:notify`, `desktop:focus`).
- **Automatic Updates** — Powered by `electron-updater` targeting GitHub Releases. Users only need to install `CashVault Setup 0.6.0.exe` once; future updates download and install automatically in the background.

> **Note:** Because the Windows installer is not code-signed, Windows SmartScreen may show a warning on first launch. Click **More info → Run anyway** to install.

---

## 🏗️ Architecture

CashVault follows a feature-oriented React architecture separating UI components, feature logic, data models, context providers, hooks, utilities, and Electron desktop integration. For an in-depth walkthrough of the app entry point, routing, and context providers, see the [DeepWiki documentation](https://deepwiki.com/hazemelmaghraby/cashvault/1.2-application-entry-routing-and-providers).

```text
├── electron/
│   ├── main.cjs        # Electron main process, auto-updater, IPC handlers
│   ├── preload.cjs     # Secure contextBridge preload script
│   └── icon.ico        # Window & notification icon
│
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── constants/
│   │   ├── layout/
│   │   └── ui/
│   ├── context/
│   ├── features/
│   │   ├── Dashboard/
│   │   ├── Drafts/
│   │   ├── LandingPage/
│   │   ├── Transactions/
│   │   ├── Wallets/
│   │   └── ...
│   ├── hooks/
│   ├── utils/
│   ├── App.tsx
│   └── main.tsx
```

---

## 📚 Documentation

Explore the architecture, application entry, routing, and context providers on DeepWiki:

- **[Application Entry, Routing, and Providers](https://deepwiki.com/hazemelmaghraby/cashvault/1.2-application-entry-routing-and-providers)**

---

## ⚙️ Technology Stack

### Frontend
| Technology | Purpose |
|---|---|
| React 19 | UI framework |
| TypeScript 6 | Type safety |
| Vite 8 | Development & build tooling |
| Tailwind CSS 4 | Styling |
| React Router 7 | Application routing |
| Zustand 5 | Client state management |
| Recharts 3 | Financial charts |
| Framer Motion & GSAP | Animations |
| React Hook Form | Form handling |
| jsPDF & `html2canvas-pro` | PDF report export |
| Lucide React | Icons |

### Backend & Infrastructure
| Technology | Purpose |
|---|---|
| Firebase Authentication | User authentication |
| Cloud Firestore | Persistent database |
| Firestore Security Rules | Data authorization |

### Platform Integration
| Technology | Purpose |
|---|---|
| Capacitor 8 | Android application |
| Electron 45 | Windows desktop application |
| `electron-builder` 26 | NSIS Windows packaging |
| `electron-updater` 6 | Automatic GitHub Release updates |

---

## 📦 Installation & Development

### 1. Clone the repository
```bash
git clone [https://github.com/hazemelmaghraby/cashvault.git](https://github.com/hazemelmaghraby/cashvault.git)
cd cashvault
```

### 2. Install dependencies
```bash
npm install
```

### 4. Run in development
```bash
# Web (Vite)
npm run dev

# Windows Desktop (Electron + Vite)
npm run electron:dev
```

---

## 🚀 Releasing a New Windows Update

Because `electron-updater` is configured against GitHub Releases:

1. Bump `"version"` in `package.json` (e.g., `0.6.0` → `0.6.1`).
2. Run `npm run electron:build`.
3. Create a new GitHub Release tagged **`v0.6.1`** (matching `package.json` with a `v` prefix).
4. Upload all three files from `release/`:
   - `CashVault Setup 0.6.1.exe`
   - `CashVault Setup 0.6.1.exe.blockmap`
   - `latest.yml`
5. Click **Publish release**.

Existing desktop users will automatically receive the update in the background on next launch.

---

## 📈 Development Status

- [x] Foundation, routing, theme system & reusable UI components
- [x] Firebase Authentication, protected routes, roles & invitation-only closed beta
- [x] Wallets CRUD, validation & atomic balance management
- [x] Income, Expense & Transfer transactions, grouping, drafts & receipts
- [x] Search, filtering, sorting & detailed transaction view
- [x] Dashboard with Recharts visualizations & PDF/print reports
- [x] Responsive Web app & Android app (Capacitor)
- [x] Windows desktop app (Electron), custom icon, hidden menu bar, native notifications & `Setup.exe` installer
- [x] Automatic Windows updates via `electron-updater` & GitHub Releases

---

## 🗺️ Roadmap

- [ ] Budget management, monthly budgets & spending limits
- [ ] Recurring & scheduled transactions
- [ ] Advanced transaction editing & attachments
- [ ] Detailed financial analytics, wallet performance & income/expense trends
- [ ] CSV export & financial statement generation
- [ ] Budget alerts, spending notifications & financial reminders
- [ ] AI-powered financial insights & recommendations
- [ ] Multi-currency improvements, Arabic language support & improved offline capabilities

---

## 🤝 Contributing

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes using conventional commits (`feat:`, `fix:`, `refactor:`, `style:`, `docs:`, `chore:`).
4. Push the branch: `git push origin feature/my-feature`
5. Open a Pull Request.

---

## 👨‍💻 Author

**Hazem Muhammed El-Maghraby** — Computer Science student and frontend developer.

---

## 💰 CashVault

**Secure. Organized. Yours.**
