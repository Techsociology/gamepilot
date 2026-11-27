# 🎮 GamePilot

> A request-and-queue manager for game-install and console-repair shops — self-hosted, bilingual, dark and light.

![License](https://img.shields.io/badge/license-MIT-blue)
![Node](https://img.shields.io/badge/Node-22+-5fa04e?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-better--sqlite3-003b57?logo=sqlite&logoColor=white)
[![Crowdin](https://badges.crowdin.net/gamepilot/localized.svg)](https://crowdin.com/project/gamepilot)


Customers sign up, pick their console and the games they want (or describe a repair), and track the request. The shop owner accepts it, moves it through the queue, prints a thermal receipt and sees reports. Each shop runs its own copy with its own SQLite database.

<p align="center">
  <img src="./pictures/GamePilot-01-dashboard-dark.png" width="700" />
</p>

---

## ✨ Features

| Feature | Details |
|---|---|
| Two roles | **Owner** runs the shop; **customers** register, submit and follow their own requests |
| Request queue | Pending → accepted → in progress → ready → delivered (or rejected), with status history and notes |
| Game installs & repairs | Customers pick from the catalog or add their own titles; repairs carry an issue description and service logs |
| Game catalog | Cover images, sizes, and **per-platform availability and size** (e.g. a title that is PS5-only or larger on PS5) |
| Platforms | PS3 / PS4 / PS5 built in; add your own (Xbox, Switch…) and map console models to them |
| Console models & storage | Owner defines models and storage options; customers choose from them |
| Receipt editor | Customizable thermal receipt (logo, blocks, footer) with print-ready preview |
| Reports | Request statistics for the shop over a chosen date range |
| Backups | Optional scheduled SQLite backups, plus JSON export/import from the UI |
| User management | Owner can list and manage accounts; tokens are revocable |
| First-run guide | After setup, a three-step guide for models & storage, receipt and games |
| languages | RTL-aware UI; translations managed on Crowdin |
| Light / Dark theme | Persisted per browser |

<p align="center">
  <img src="./pictures/GamePilot-02-games-dark.png" width="340" />
  <img src="./pictures/GamePilot-03-new-request-light.png" width="340" />
</p>

---

## 🚀 Getting started

### Requirements

- [Node.js](https://nodejs.org/) 22 or newer
- [Git](https://git-scm.com/) (or download the repository as a ZIP from GitHub)

### Run it

```bash
# 0. Get the code
git clone https://github.com/Techsociology/gamepilot.git
cd gamepilot

# 1. Backend (API on http://localhost:4000)
cd backend
cp .env.example .env        # Windows: copy .env.example .env
npm install
```

Open `backend/.env` and set `JWT_SECRET` to a long random string. You can generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then start the backend:

```bash
npm run dev
```

In a second terminal, start the frontend (UI on http://localhost:5173):

```bash
cd frontend
cp .env.example .env        # Windows: copy .env.example .env
npm install
npm run dev
```

The `.env` file matters: without it, the frontend starts in demo mode (data kept in the browser, no backend).

The Vite dev server proxies `/api` to the backend, so both terminals must stay open.

**Changing settings later** (port, phone country code, automatic backups…): edit `backend/.env` or `frontend/.env` in any text editor, then stop the command in that terminal (Ctrl+C) and run `npm run dev` again so it picks up the change. Every variable is listed under [Configuration](#configuration) below.

### First steps

1. Open `http://localhost:5173`. The first visit asks you to create the **owner account** and name your shop.
2. A short guide follows: console models and storage sizes, then your receipt text. Everything can be skipped and changed later in **Settings**.
3. Add your games under **Games**, then share the address with customers. They sign up, pick their console and games, and submit a request.
4. Requests appear on your **Dashboard**, where you accept them, move them through the queue and print the receipt.

### Using it on your shop network

The frontend listens on all network interfaces, so phones and other computers on the same network can open `http://<this-computer's-IP>:5173`. Allow port 5173 through the computer's firewall if needed (the browser reaches the API through that same port). See the HTTPS note below before exposing it to the internet.

### Hosting on a server

GamePilot needs a server that keeps running and has a **persistent disk**, because the database is a SQLite file. A small VPS (Ubuntu or similar) works. Static hosts (GitHub Pages, Netlify) can't run the API, and hosts with an ephemeral filesystem (for example free tiers that reset their disk) lose your data. Run **one** copy only.


### Configuration

Settings live in two `.env` files that you create by copying the matching `.env.example`. They are plain text, ignored by Git, and meant to be edited.

| File | Read when | After editing |
|---|---|---|
| `backend/.env` | the backend starts | restart the backend |
| `frontend/.env` | the frontend is **built** (`npm run build`) or the dev server starts | rebuild, or restart `npm run dev` |

**Backend `.env`**

| Variable | Default | Purpose |
|---|---|---|
| `JWT_SECRET` | — (required) | Signs login tokens. Changing it signs everyone out |
| `ALLOWED_ORIGIN` | — | Website address allowed to call the API, e.g. `https://yourshop.example.com` |
| `DATABASE_URL` | `backend/gamepilot.sqlite` | SQLite file path. Pointing it elsewhere starts a different (empty) database |
| `PORT` | `4000` | API port |
| `DEFAULT_COUNTRY_CODE` | `98` | Dial code assumed for phone numbers typed without `+` or `00` |
| `TRUST_PROXY` | `loopback` | Express `trust proxy` value; keep the default when a proxy runs on the same machine |
| `BACKUP_ENABLED` | `false` | Set `true` for scheduled database backups |
| `BACKUP_INTERVAL_HOURS` | `24` | Hours between backups |
| `BACKUP_KEEP` | `14` | Number of backups to keep |
| `BACKUP_DIR` | `backend/backups` | Where backups are written |

**Frontend `.env`**

| Variable | Default | Purpose |
|---|---|---|
| `VITE_DATA_PROVIDER` | `mock` | `api` uses the real backend; `mock` is a demo that keeps data in the browser. The example file sets `api` |
| `VITE_API_BASE_URL` | `http://localhost:4000/api` | API address. The example file sets `/api` so the dev server or your reverse proxy forwards it |
| `VITE_DEFAULT_COUNTRY_CODE` | `98` | Demo mode only. With the real backend, `DEFAULT_COUNTRY_CODE` above is used |

Never commit `.env`, and keep `JWT_SECRET` private.

> ⚠️ **Use HTTPS on the internet.** Over plain HTTP, passwords and tokens travel in the clear. Put the app behind a TLS-terminating reverse proxy (Caddy, nginx…) and set `TRUST_PROXY` accordingly. The database and backups live in the `backend/` folder — keep them private and back them up.

### Forgot the owner password?

```bash
cd backend
npm run reset-owner
```

### Tests

```bash
cd backend  && npm run test:all     # API suites against a throwaway database
cd frontend && npx vitest run       # UI unit tests
```

---

## 🗂️ Project structure

```
backend/
  src/
    app.ts              Express app, body limits, rate limiting
    index.ts            Entry point (env checks, backups, listen)
    db.ts               SQLite schema + versioned upgrades
    schemas.ts          Zod request validation
    serializers.ts      DB rows → API shapes
    routes/             auth, customers, products, requests, shop, backup
    resetOwner.ts       Owner password reset CLI
  tests/                API test suites (.mjs)
frontend/
  src/
    pages/              Dashboard, catalog, new request, settings, welcome guide…
    components/         Layout, receipt, platform picker…
    context/            Auth, shop and theme state
    data/               DataProvider interface + API and mock providers
    i18n/               i18next setup
  locales/              en.json (source) and translated files
shared/                 Constants and phone validation used by both sides
crowdin.yml             Crowdin file mapping
.github/workflows/      Crowdin sync
```

---

## 🌍 Translations

`frontend/locales/en.json` is the source. A GitHub Action uploads it to [Crowdin](https://crowdin.com/project/gamepilot) when it changes and commits the latest translations back to the repository (weekly, or on demand). A language is offered in the UI once at least 70% of it is translated; missing strings fall back to English. See [CONTRIBUTING.md](./CONTRIBUTING.md) to help translating.

- Missing language? Open an issue or ask on Crowdin, and it will be added.

---

## Acknowledgements

| Project | Role |
|---|---|
| [React](https://react.dev/) | UI library |
| [Vite](https://vite.dev/) | Build tool & dev server |
| [TypeScript](https://www.typescriptlang.org/) | Type safety |
| [Express](https://expressjs.com/) | API server |
| [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) | SQLite driver |
| [Zod](https://zod.dev/) | Validation |
| [i18next](https://www.i18next.com/) | Internationalization |
| [Crowdin](https://crowdin.com/) | Translation management |

Built with assistance from [Claude](https://claude.ai) (Anthropic AI) ❤️

See [CONTRIBUTING.md](./CONTRIBUTING.md) for the full contribution guide.

---

## 📄 License

[MIT](./LICENSE) — use it, remix it, run your own shop with it.
