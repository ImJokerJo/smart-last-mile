# Smart Last Mile (Team 8, KQC7017)

One web app, five modules (F1-F5). AI tools: read `AGENTS.md` and `CONTRACT.md` first.

**New to AI coding? Start here:** [docs/AI-GUIDE.md](docs/AI-GUIDE.md) (中文: [docs/AI-GUIDE_ZH.md](docs/AI-GUIDE_ZH.md))

**完全不知道从哪里开始？** 复制 [docs/HELP-PROMPT_ZH.md](docs/HELP-PROMPT_ZH.md) 里的提示词，粘贴到 ChatGPT 或豆包，它会一步步带你。

![Architecture](docs/SLM_Architecture.png)

Editable source: `docs/SLM_Architecture.drawio` (draw.io).

## Run locally
```
npm install
npm run dev          # http://localhost:5173
npm run dev:local    # same app on a local test database with sample data (needs Java 21; not for Codespaces)
                     # sign in as admin@example.com, dispatcher@example.com or commuter@example.com, password: password
npm run test:rules   # Firestore rules tests (needs Java 11+)
```

## One-time setup (integrator)
1. Firebase Console: create project, add a Web app, copy its config into `src/shared/firebase.js`.
2. Firebase Console: Authentication > Sign-in method > enable Email/Password. Firestore > Create database (production mode).
3. Deploy rules and indexes: `npx firebase login` then `npx firebase deploy --only firestore --project <project-id>`. Repeat after every merge that changes `firestore.rules` or `firestore.indexes.json`.
4. Make yourself admin: after steps 1-3, open the app > **Account** > **Create account** (this creates your `users` record). Then Firebase Console > Firestore > `users` > your record > set `role` to `admin` and reload the app. Give teammates test roles the same way.
5. GitHub: Settings > Pages > Source = GitHub Actions. Settings > Branches > protect `main` (require PR + CI check).
6. Firebase Console: Authentication > Settings > Authorized domains > add `<user>.github.io`.
7. GitHub: Settings > Collaborators > invite each teammate, after `main` is protected (step 5).

## Sample data (integrator)
Made-up records so every module can be built before the live feed runs. All ids start with `SAMPLE_`.
1. Firebase Console: Project settings > Service accounts > Generate new private key. Save it **outside** this folder. Never commit it or paste it into an AI.
2. `GOOGLE_APPLICATION_CREDENTIALS=<path to key> npm run seed -- --live` (PowerShell: `$env:GOOGLE_APPLICATION_CREDENTIALS="<path>"; npm run seed -- --live`).
3. Run it again for fresh times. Add `--remove` to delete all sample and replay records.

## Live feed job (F1, integrator)
1. GitHub: Settings > Environments > New environment `live-feed`. Under Deployment branches choose **Selected branches** and add `main` only. Then add the environment secret `FIREBASE_SERVICE_ACCOUNT` and paste the whole service-account key file (see Sample data, step 1). Do **not** save it as a repository secret: any collaborator's branch could read it, and this key bypasses all security rules.
2. `replay` needs the sample data loaded. `live` needs the real timetable, at most 30 monitored routes.
3. GitHub: Actions > **Live feed** > Run workflow. `replay` plays a made-up feed that shows every normal and error case. `live` reads data.gov.my every 30 seconds.

data.gov.my allows 4 requests a minute and the job uses all 4, so never run two live copies.

## Modules
| Folder | Module | Owners |
|---|---|---|
| `src/modules/f1` | F1 Acquire Transport Data | 8a Kan Yip Phang, Ruan Xinyi |
| `src/modules/f2` | F2 Validate Information | 8b Yu Gefei, Deng Kaihua |
| `src/modules/f3` | F3 Detect Disruption | 8c Liu Ruiying, Xie Qinsheng |
| `src/modules/f4` | F4 Generate Journey Plan | 8d Xu Mingyue, Sun Manjia |
| `src/modules/f5` | F5 Communicate Action Guidance | 8e Peng Kan |
