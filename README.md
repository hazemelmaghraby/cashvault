# 💰 CashVault

> A modern, multi-platform personal finance application built to help users track, organize, and understand their money.

![CashVault](https://img.shields.io/badge/CashVault-Personal%20Finance-amber)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-Latest-646CFF?logo=vite)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-Latest-06B6D4?logo=tailwindcss)
![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?logo=firebase&logoColor=black)
![Release](https://img.shields.io/badge/Release-Closed%20Beta-orange)

**CashVault is currently in a closed beta. Registration is invitation-only.**

---

## 📌 Overview

CashVault is a personal finance management application designed around a simple idea:

> **Give users a clear, structured, and reliable view of their money.**

It provides a centralized place to manage financial wallets, record income and expenses, transfer money between wallets, organize transactions, and review financial activity through dashboards and reports.

CashVault has grown beyond a browser-based application. It is being developed for multiple platforms while maintaining a shared application foundation:

- **Web** — access CashVault through a browser.
- **Android** — an Android application powered by Capacitor.
- **Windows** — a desktop application distributed through a Windows installer (`Setup.exe`), built with Electron.

The project focuses on clean and responsive interfaces, reusable React components, consistent financial operations, user-specific data, and an extensible application architecture.

CashVault uses a dark, elegant black-and-gold visual identity, with subtle gradients, glass-like surfaces, and a structured information hierarchy.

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

The closed beta model allows CashVault to be tested with a controlled group of users before any wider release.

### 💳 Wallet Management

Wallets represent the different places where a user's money is stored.

Examples include:

- Cash.
- Bank accounts.
- Debit cards.
- Savings accounts.
- Other financial accounts.

Wallet functionality includes:

- Creating wallets.
- Viewing wallet information.
- Updating wallet information.
- Deleting wallets.
- Input validation.
- Confirmation before destructive operations.
- Persistent wallet data.
- Automatic balance management.

Each wallet maintains its own balance and can be associated with multiple transactions.

### 💸 Transaction Management

Transactions are at the center of CashVault. The application supports three primary transaction types.

#### Income

Money entering a wallet.

```text
Salary → Bank Account
```

#### Expense

Money leaving a wallet.

```text
Bank Account → Food
```

#### Transfer

Money moving between two wallets.

```text
Checking Account → Savings Account
```

Transfers are handled differently from income and expenses because they move money between the user's own wallets rather than representing an external gain or loss.

A transaction can include information such as:

- Transaction ID.
- Title and description.
- Transaction type.
- Amount and currency.
- Category.
- Source wallet and destination wallet.
- Transaction date.
- Status.
- Balance before and after the transaction.
- Receipt information.
- Creation and last-update timestamps.

### 🗂️ Grouped Transactions

CashVault supports grouped transactions to make transaction history easier to browse and understand.

Instead of treating every transaction as an entirely separate item in the interface, related transaction activity can be presented in groups. This provides a more organized view of financial activity and makes larger transaction histories easier to navigate.

### 📝 Drafts

The Drafts feature gives users a place to keep unfinished transaction entries.

Users can save a transaction as a draft rather than completing it immediately, then return to it when they are ready. This provides flexibility when entering financial activity and helps prevent unfinished entries from being lost among completed transactions.

Drafts are distinct from completed financial transactions and are managed through the dedicated Drafts experience.

### 🔄 Wallet Balance Updates

CashVault updates wallet balances when financial transactions are processed.

#### Income

```text
New Balance = Previous Balance + Amount
```

#### Expense

```text
New Balance = Previous Balance - Amount
```

#### Transfer

```text
Source Wallet      Destination Wallet
      │                    │
      ▼                    ▼
 Amount deducted     Amount added
```

Transfers update both the source and destination wallet balances. Financial updates use Firestore transaction handling to help maintain consistency when related records are changed.

### 🏷️ Categories

Transactions can be organized using categories.

Examples include:

- Food.
- Transportation.
- Bills.
- Entertainment.
- Shopping.
- Salary.
- Other financial categories.

Categories help users filter transactions, understand spending patterns, and organize financial activity for reporting.

### 📊 Dashboard

The dashboard provides a high-level overview of the user's financial activity.

It includes:

- Financial totals.
- Recent transactions.
- Income and expense visualization.
- Wallet information.
- Financial activity summaries.

Charts are implemented using Recharts.

### 🔎 Transaction Search, Filtering & Sorting

The Transactions page provides tools for finding and reviewing financial activity.

Users can search transactions and filter them by:

- Wallet.
- Category.
- Transaction type.

Supported transaction types include:

```text
All Types
Income
Expense
Transfer
```

Transactions can also be sorted by:

- Newest.
- Oldest.
- Highest amount.
- Lowest amount.

Wallet and category filters use the user's existing wallet and category data.

### 🔍 Transaction Details

Each transaction is represented by a compact transaction card. A **More Details** action opens a dedicated transaction details view.

Depending on the transaction, the details view can display:

- Transaction type.
- Title and amount.
- Category.
- Wallet and destination wallet.
- Currency and status.
- Balance before and after.
- Transaction date.
- Description.
- Transaction ID.
- Creation and last-update timestamps.
- Receipt information.

Available actions include viewing an attached receipt, deleting the transaction, and closing the details view.

### 🧾 Receipts

Transactions can contain receipt information to associate supporting documentation with financial activity.

When a receipt is attached, users can access it from the transaction details view.

### 📑 Reports

CashVault includes a reports section for reviewing financial activity across different periods.

Supported reporting periods include:

- Daily.
- Weekly.
- Monthly.
- Custom periods, where available.

The reporting experience includes financial summaries, category spending analysis, financial statistics, and export functionality.

PDF reports and transaction export functionality are included.

---

## 📦 Supported Platforms

CashVault is being developed for web, mobile, and desktop environments.

| Platform | Technology | Distribution |
|---|---|---|
| Web | React + Vite | Browser |
| Android | Capacitor | Android application (`.apk`) |
| Windows | Electron | Windows installer (`Setup.exe`) |

### 🌐 Web

The web application provides the main CashVault experience through a browser, with a responsive layout for desktop, tablet, and mobile screens.

### 📱 Android

The Android application is built from the web application using Capacitor.

Capacitor provides the native Android project while allowing CashVault to reuse its existing React application and core functionality.

### 🖥️ Windows

The Windows desktop application is packaged with Electron.

The application can be distributed as a Windows installer named `Setup.exe`, allowing beta users to install CashVault on their Windows computers.

---

## 🎨 Design System

CashVault follows a fintech-inspired visual language.

The visual direction combines:

- Dark surfaces.
- Gold and amber accents.
- Subtle gradients.
- Glass-like surfaces.
- Clear typography and information hierarchy.

CSS variables are used to maintain consistent styling across the application. Examples include:

```css
--background
--surface
--surface-elevated
--border
--border-hover
--text-primary
--text-secondary
--text-muted
--accent
--accent-hover
--income
--expense
```

Using theme variables makes it possible to adjust the application's visual identity without manually changing every component.

---

## 📱 Responsive Design

The interface adapts to different screen sizes.

### Desktop and tablet

The layout uses:

- Sidebar navigation.
- Top navigation bar.
- Expanded content area.

### Mobile

The desktop sidebar is replaced by a mobile bottom navigation, keeping the main sections accessible while preserving screen space.

---

## 👤 User Profiles & Roles

CashVault includes user profiles and role-aware interface styling.

The documented role system includes:

```text
User
Moderator
Staff
Administrator
Owner
```

Roles can have distinct labels and visual treatments, including avatar styling, accent colors, and navigation states.

Role-aware permissions are also used for restricted administrative functionality, including invitation management.

---

## 🏗️ Architecture

CashVault follows a feature-oriented React architecture. The application separates interface components, feature logic, data models, context providers, hooks, utilities, and routing.

A simplified source structure looks like this:

```text
src/
│
├── assets/
│
├── components/
│   ├── constants/
│   ├── layout/
│   └── ui/
│
├── context/
│
├── features/
│   ├── Dashboard/
│   ├── Drafts/
│   ├── LandingPage/
│   ├── Transactions/
│   ├── Wallets/
│   └── ...
│
├── hooks/
│
├── utils/
│
├── App.tsx
└── main.tsx
```

The exact project structure may evolve as new features are introduced.

### Reusable Components

CashVault uses reusable UI components to reduce duplication and keep the interface consistent.

Examples include:

- Buttons.
- Cards.
- Inputs.
- Select controls.
- Modals.
- Loading states.
- Navigation components.

### Custom Hooks & Context

Application logic is separated into reusable hooks and context providers.

Examples include:

```tsx
useWallet()
useTransaction()
useCategory()
useAuth()
```

These provide components with access to application state and actions without requiring each component to manage the underlying data implementation.

---

## 🔥 Backend & Infrastructure

Firebase provides the backend infrastructure used by CashVault.

The application uses:

| Firebase Service | Purpose |
|---|---|
| Firebase Authentication | User authentication |
| Cloud Firestore | Persistent application data |
| Firestore Security Rules | Database authorization |

Firestore stores application data such as users, wallets, transactions, categories, and other feature-related records.

---

## 🗄️ Data Model

The transaction model is structured around relationships between financial entities.

A simplified transaction interface is:

```ts
interface Transaction {
  id: string;
  type: "income" | "expense" | "transfer";
  walletId: string;
  title: string;
  amount: number;
  description?: string;
  categoryId: string;
  date: Date | string;
  toWalletId?: string;
  receiptUrl?: string;
  receiptId?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  currency: string;
  status?: string;
  balanceBefore?: number;
  balanceAfter?: number;
}
```

### Relationships

```text
User
 │
 ├── Wallets
 │    └── Transactions
 │
 ├── Categories
 │
 └── Financial activity
```

Transfers additionally connect a source wallet with a destination wallet.

---

## 🔐 Security

Because CashVault handles financial information, data isolation and authorization are important parts of the architecture.

Firebase Authentication identifies the current user. Firestore Security Rules are responsible for enforcing which data users can access and which operations they are permitted to perform.

Frontend checks improve the user experience, but they must not be treated as the only security layer. Actual authorization must be enforced through backend/database security rules.

---

## ⚙️ Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React 19 | UI framework |
| TypeScript | Type safety |
| Vite | Development and build tooling |
| Tailwind CSS | Styling |
| React Router | Application routing |
| Recharts | Financial charts |
| GSAP | Page and list animations |
| Framer Motion | UI animation |
| React Hook Form | Form handling |

### Backend and infrastructure

| Technology | Purpose |
|---|---|
| Firebase Authentication | Authentication |
| Firebase Firestore | Database |
| Firebase Security Rules | Data authorization |

### Platform integration

| Technology | Purpose |
|---|---|
| Capacitor | Android application |
| Electron | Windows desktop application |

---

## 📦 Installation & Development

The following instructions are for developers setting up the project locally. They are separate from installing the packaged Android or Windows applications.

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/cashvault.git
cd cashvault
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Firebase

Create a Firebase project and enable:

- Firebase Authentication.
- Cloud Firestore.

Create a Firebase web application and obtain its configuration values.

Create a local `.env` file in the project root:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

Do not commit your `.env` file or private credentials to GitHub.

### 4. Run the development server

```bash
npm run dev
```

Vite will provide a local development URL, typically:

```text
http://localhost:5173
```

### 5. Create a production build

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

---

## 📱 Platform Builds

### Android

CashVault uses Capacitor to integrate the web application with an Android project.

After configuring the Android project and building the web application, synchronize the web assets and native project:

```bash
npx cap sync android
```

Open the Android project in Android Studio to build or generate an APK.

### Windows

The Windows desktop application uses Electron to package CashVault as a desktop application.

The Windows release is distributed through an installer:

```text
Setup.exe
```

The exact packaging commands depend on the Electron build configuration in the project.

---

## 🧪 Development Philosophy

CashVault is developed with a focus on maintainability and consistency rather than simply making individual features work.

### Separation of concerns

Business logic should not be tightly coupled to presentation components.

### Reusability

Common UI and application logic should be reusable.

### Type safety

TypeScript helps make application models explicit and reduces avoidable runtime errors.

### Financial consistency

Financial operations should produce predictable results, especially when multiple wallet balances are affected.

### Responsive design

Features should remain usable across supported screen sizes and platforms.

### Extensibility

The architecture should allow new financial features to be added without rewriting the existing application.

---

## 📈 Development Status

CashVault is actively being developed and is currently in an invitation-only closed beta.

### Foundation

- [x] Project setup.
- [x] Routing.
- [x] Reusable UI components.
- [x] Theme and layout system.
- [x] Feature-oriented folder structure.

### Authentication & Access

- [x] Firebase Authentication.
- [x] Protected routes.
- [x] Role-aware access.
- [x] Invitation code generation and management.
- [x] Invitation code redemption.
- [x] Invitation-only beta access.

### Wallets

- [x] Wallet creation, reading, updating, and deletion.
- [x] Wallet validation.
- [x] Delete confirmation.
- [x] Persistent wallet storage.
- [x] Wallet state management.
- [x] Balance management.

### Transactions

- [x] Transaction data model.
- [x] Income transactions.
- [x] Expense transactions.
- [x] Wallet-to-wallet transfers.
- [x] Automatic wallet balance updates.
- [x] Persistent transaction data.
- [x] Transaction search.
- [x] Transaction filtering.
- [x] Transaction sorting.
- [x] Transaction details.
- [x] Receipt access.
- [x] Transaction deletion.
- [x] Grouped transactions.
- [x] Drafts feature.

### Dashboard & Reports

- [x] Financial totals.
- [x] Recent transactions.
- [x] Income and expense visualization.
- [x] Wallet information.
- [x] Reports section.
- [x] Daily, weekly, and monthly reports.
- [x] Category spending analysis.
- [x] Financial statistics.
- [x] PDF reports.
- [x] Transaction export.

### Platform Support

- [x] Responsive web application.
- [x] Android application using Capacitor.
- [x] Windows desktop application using Electron.
- [x] Windows installer (`Setup.exe`).

---

## 🗺️ Roadmap

CashVault will continue evolving toward a more complete personal finance platform.

### Financial Management

- [ ] Budget management.
- [ ] Monthly budgets.
- [ ] Spending limits.
- [ ] Recurring transactions.
- [ ] Scheduled transactions.
- [ ] Advanced transaction editing.
- [ ] Transaction attachments.

### Reports & Analytics

- [ ] More detailed financial analytics.
- [ ] Custom date ranges.
- [ ] Wallet performance.
- [ ] Income trends.
- [ ] Expense trends.

### Exporting

- [ ] CSV export.
- [ ] Financial statement generation.

### Notifications

- [ ] Budget alerts.
- [ ] Spending notifications.
- [ ] Transaction notifications.
- [ ] Financial reminders.

### Advanced Features

- [ ] AI-powered financial insights.
- [ ] Financial recommendations.
- [ ] Advanced analytics.
- [ ] Multi-currency improvements.
- [ ] Arabic language support.
- [ ] Improved offline capabilities.

---

## 🐛 Known Development Considerations

### Dates

Transactions may contain JavaScript `Date` values, strings, or Firestore timestamps. Timestamp values should be normalized before being displayed or used in date calculations.

### Financial precision

Financial amounts require careful handling to avoid unexpected floating-point behavior. Future implementations may benefit from integer-based minor units or a dedicated decimal library.

### Firestore timestamps

Firestore timestamps are not identical to native JavaScript `Date` objects and should be handled accordingly.

---

## 🤝 Contributing

Contributions are welcome.

If you want to contribute:

1. Fork the repository.
2. Create a feature branch.

```bash
git checkout -b feature/my-feature
```

3. Make your changes.
4. Test the application.
5. Commit your changes.

```bash
git commit -m "feat: add my feature"
```

6. Push the branch.

```bash
git push origin feature/my-feature
```

7. Open a Pull Request.

---

## 📝 Commit Convention

A conventional commit style is recommended:

```text
feat: add transaction grouping
fix: correct wallet balance calculation
refactor: simplify transaction hook
style: improve transaction card
docs: update README
chore: update dependencies
```

---

## 📸 Screenshots

Add screenshots of the application here to showcase the web, Android, and Windows experiences.

---

## 👨‍💻 Author

**Hazem Muhammed El-Maghraby**

Computer Science student and frontend developer.

CashVault is being developed as a practical fintech project focused on:

- React development.
- TypeScript.
- Firebase.
- Financial data modeling.
- Responsive and multi-platform interfaces.
- State management.
- Modern frontend architecture.

---

## ⭐ Support

If you find CashVault interesting, consider giving the repository a ⭐ on GitHub.

Feedback, issues, and suggestions are welcome.

---

## 💰 CashVault

**Secure. Organized. Yours.**
