# ExpenseTracker – Personal Finance Manager

A responsive, local-first personal finance app built with React and Vite.
Track income and expenses, set budgets and see where your money goes.
All data stays in your browser.

**Live demo:** https://your-app.vercel.app

![Dashboard](docs/dashboard.png)

## Features
- Multiple local profiles with a personalised greeting and currency
- Dashboard: summary cards, income vs expense chart, spending breakdown, insights
- Transactions: add/edit in a modal, search, filter, sort, pagination, custom categories
- Budgets: one total or per category, progress bars and warnings
- Analytics: monthly and yearly trends, category analysis, savings rate
- Settings: currency, theme, JSON/CSV export and import, reset
- Dark mode, responsive layout, keyboard and screen-reader friendly

## Tech stack
React 19, Vite, JavaScript (ES modules), CSS custom properties, Lucide icons, LocalStorage

## Run locally
```bash
npm install
npm run dev
```

## Data & architecture

All data stays in the browser (LocalStorage). Each profile is separated by a unique ID:

| Key | Contents |
|---|---|
| `ft:profiles` | `[{ id, name, currency, createdAt }]` |
| `ft:activeProfile` | ID of the profile in use |
| `ft:<id>:transactions` | `[{ id, type, amount, category, desc, date }]` |
| `ft:<id>:budgets` | `[{ id, category, limit }]` (`category` is `"all"` or an expense category) |
| `theme` | `"light"` or `"dark"` |

**Adding a backend later:** components never touch `localStorage` directly. They read and
write through `useLocalStorage(key, initial)`. To use an API, replace that one hook with an
API-backed hook that returns the same `[value, setValue]`. Import/export validation lives in
`src/backup.js` and can be reused for server-side checks.