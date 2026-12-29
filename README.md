# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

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