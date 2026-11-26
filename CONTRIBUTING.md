# Contributing to GamePilot

Thanks for wanting to help! Bug fixes, UI improvements, translations and documentation are all welcome.

---

## Getting set up

```bash
git clone https://github.com/Techsociology/gamepilot.git
cd gamepilot

cd backend && cp .env.example .env   # set JWT_SECRET
npm install && npm run dev           # API on :4000

cd ../frontend && npm install && npm run dev   # UI on :5173
```

Requires Node.js 22+. Changes hot-reload.

---

## Ways to contribute

### 🌍 Translating

Translations are managed on Crowdin — please **don't edit** `frontend/locales/*.json` other than `en.json` by hand.

1. Join the project on Crowdin and translate into your language.
2. A GitHub Action commits the new translations to the repository automatically (weekly, or when a maintainer runs it).
3. A language appears in the app's language picker once it is at least 70% translated.

Adding or changing UI text? Edit `frontend/locales/en.json` (and use `t('key', 'English fallback')` in code). Pushing it to `master` uploads the new strings to Crowdin automatically.

### 🐛 Reporting a bug

Open an issue and include:
- What you expected to happen
- What actually happened
- Browser / OS / Node version
- Steps to reproduce

### 💡 Suggesting a feature

Open an issue describing what you'd like and why it fits the project. For large changes, discuss before building so we're aligned.

---

## Pull request guidelines

- **One PR per change** — keep it focused
- **Descriptive commit messages** — use `type: short description`, e.g. `feat: add platform filter` or `fix: receipt total rounding`
- **No breaking changes without discussion** — if your PR changes the database schema or API shapes, open an issue first. Schema changes need an entry in `MIGRATIONS` in `backend/src/db.ts`
- **Add tests** for backend behavior, and run both suites before opening the PR:

```bash
cd backend  && npm run test:all
cd frontend && npx vitest run && npx tsc --noEmit
```

- **Test manually** — check your change in light and dark mode, and in English and Persian (RTL) if it touches the UI

Common commit types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

---

## Code style

TypeScript with strict mode. Keep components small and focused. Use the CSS custom properties from the theme instead of hardcoded colours. All user-visible text goes through i18n. No new dependencies without a good reason.

---

## License

By contributing, you agree that your changes will be released under the project's [MIT License](./LICENSE).