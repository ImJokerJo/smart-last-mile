# AGENTS.md: rules for every AI tool working on Smart Last Mile

Read this whole file before writing code. Also read CONTRACT.md.

## What this is
One web app for Team 8 (KQC7017). Five modules F1-F5 share one login, one navigation, one Firebase project.
Stack: React 18 + Vite, react-router-dom (HashRouter), Firebase Auth + Firestore. Hosted on GitHub Pages.

## Hard rules
1. **Only edit files inside your own module folder** `src/modules/fN/`. Never edit `src/shared/`, `src/App.jsx`, `firestore.rules` or another module. Need a change there? Say so in the PR description.
2. **Firebase only.** Import `{ db, auth }` from `src/shared/firebase.js`. Do not call `initializeApp`, do not add Supabase, Next.js, Tailwind, or a new backend. Do not add npm packages without the integrator's OK.
3. **Collections start with your module prefix** (`f2_...`) and are listed in CONTRACT.md. Document ids = the ERD identifier(s) joined by `_` (e.g. `VEH_ID_VP_FeedTimestamp`) so duplicates overwrite instead of piling up.
4. **Field names = Part 2 ERD attribute names** (e.g. `VP_Latitude`, `TRP_ID`). This is how the report shows ERD -> cloud schema.
5. Use the shared helpers: `useAuth()` / `<RequireRole roles={[...]}>` from `src/shared/auth.jsx`, `exportCsv()` from `src/shared/exportCsv.js`, classes from `src/shared/theme.css` (`card`, `row`, `error`, `muted`). No new colour schemes.
6. Roles are exactly: `commuter`, `dispatcher`, `admin`.

## Every module must have (assignment requirements)
- Create / read / update / delete on its own main data. Logs and audit trails are not edited or deleted. If CONTRACT.md says something different from this file, CONTRACT.md wins.
- A realtime view using Firestore `onSnapshot`.
- An **Export CSV** button (`exportCsv`).
- Its Part 2 use case main flow **and** its alternative/exception flows, with clear on-screen feedback (success, error, empty, loading).
- Role checks for anything not meant for every user.
- Works on a phone (360 px wide) and on desktop.
- Concurrent edits to the same document use `runTransaction`.

## Security
- Writes require login. Validate input in the form. Describe the rule your collection needs (who reads, who writes, types, lengths) in the PR description; the integrator adds it to `firestore.rules` and deploys it.
- No secrets in `src/`. (The Firebase web config is public by design; protection comes from `firestore.rules`.)
- Never use `dangerouslySetInnerHTML` or `eval`.
- Before opening a PR, review your diff against the OWASP Top 10 and say what you checked.

## Workflow
- Work on a branch named `fN-yourname`. Open a pull request into `main`. CI must be green (build + rules tests) before merge.
- Keep your prompts and the AI's key answers in your own prompt log (needed for the report).
- Small PRs. One feature per PR.
