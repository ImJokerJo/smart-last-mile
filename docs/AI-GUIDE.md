# Beginner guide: build your module with ChatGPT or Doubao

For Team 8 members with little AI coding experience. 30 minutes to set up once, then follow the daily loop.
中文版: [AI-GUIDE_ZH.md](AI-GUIDE_ZH.md)

## The idea in one paragraph
ChatGPT or Doubao **writes** the code; you **paste** it into the repo, **check** it in the browser, and **save** it (commit). The AI cannot see the repo, so you always give it the files it needs. Small steps, test after every step.

---

## Part A. One-time setup (30 min)

### A1. GitHub (where the code lives)
1. Create a GitHub account if you don't have one. Send your username to Desmond so he can add you to `ImJokerJo/smart-last-mile`.
2. Accept the invite email.

### A2. Codespaces (edit and run the app in your browser, no installs)
1. Open https://github.com/ImJokerJo/smart-last-mile
2. Green **Code** button > **Codespaces** tab > **Create codespace on main**. A VS Code window opens in your browser.
3. **Make your own branch first.** Bottom-left, click `main` > **Create new branch** > `f2-yourname`. Check the bottom-left now shows your branch, not `main`.
4. In the terminal at the bottom, run:
   ```
   npm install
   npm run dev
   ```
5. A pop-up says "port 5173 is available" > **Open in Browser**. That is your private preview of the app.
6. Next time: github.com > your profile > **Codespaces** > open the same one. (Free plan has monthly hours; **stop** the codespace when done.)

### A2b. Your test account
1. In the preview, open **Account** > enter an email and a password you use nowhere else > **Create account**. New accounts are always `commuter`.
2. Need `dispatcher` or `admin` to test your screens? Send Desmond that email and the role. When he confirms, reload the page.

### A3a. ChatGPT: make a Project
1. chatgpt.com > left sidebar > **New project** > name it `Smart Last Mile F2` (your module).
2. Project **Files**: upload `AGENTS.md`, `CONTRACT.md` (download from the repo), your **Part 2 use case**, your **ERD** image, and your **Figma screen** images.
3. Project **Instructions**: paste the **Setup prompt** below.
4. Start every new chat **inside this project**.

### A3b. Doubao (豆包): make an Agent (智能体)
1. doubao.com > **创建智能体** (Create agent) > name `Smart Last Mile F2`.
2. In **设定描述** (role setting), paste the **Setup prompt** below.
3. In each new chat, attach `AGENTS.md`, `CONTRACT.md`, your use case, ERD and Figma images first (Doubao agents may not keep files between chats, so re-attach them).

### Setup prompt (copy exactly, change the first line)
```
I am [YOUR NAME], building module [F2 Validate Information] in folder src/modules/[f2]/ of the
Smart Last Mile web app (React 18 + Vite + Firebase Auth + Firestore, hosted on GitHub Pages).
I am a beginner. Follow AGENTS.md and CONTRACT.md strictly.

How to work with me:
1. Only create or change files inside src/modules/[f2]/. Never touch src/shared/, App.jsx or other modules.
2. Use only Firebase from '../../shared/firebase' and the helpers in src/shared/. No new npm packages,
   no Supabase, no Next.js, no Tailwind.
3. Collection names start with [f2]_ ; field names are my Part 2 ERD attribute names;
   document id = the ERD identifier(s) joined with _.
4. Work in SMALL steps: one screen or one feature per answer.
5. Always give the FULL file content with its file path as the first line. Never give partial snippets
   like "...rest unchanged".
6. After the code, tell me in simple words: what it does, how to test it in the browser, and what I
   should see.
7. If my request is unclear, ask me questions before writing code.
8. Every screen needs: loading, empty, success and error messages; works on a phone; role checks;
   an Export CSV button using exportCsv(); realtime data with onSnapshot.
9. Before I open a pull request, review the code against the OWASP Top 10 and list what you checked.
```

---

## Part B. Daily loop (repeat for each feature)

**Start of each day, get the team's latest code.** In the terminal: `git pull origin main`, then `npm install`. If CONTRACT.md or AGENTS.md changed, upload the new copy to your AI.

| Step | You do | Prompt to paste |
|---|---|---|
| 1 Plan | Pick ONE small thing from your Figma screen | "Here is my Figma screen [image]. List the smallest steps to build it. Don't write code yet." |
| 2 Build | Ask for step 1 only | "Do step 1. Current file content: [paste the whole current file, or say 'new file']." |
| 3 Paste | In Codespaces, open/create the file the AI named, select all, paste, save | – |
| 4 Test | Look at the preview tab (it refreshes itself) | – |
| 5a Works | Save your progress: Source Control icon (left bar) > message "f2: add report list" > **Commit** > **Sync** | – |
| 5b Broken | Copy the **exact** red error (browser or terminal) | "This error appears: [paste]. Here is the file: [paste whole file]. Fix it and explain why it happened." |
| 6 Log | Add the prompt and a one-line result to `src/modules/f2/PROMPT_LOG.md` | – |

**Stuck after 3 tries?** Start a NEW chat in the same project/agent: "Summary: I'm building X, I tried Y, the error is Z. Here is the file." Long chats make the AI confused.

## Part C. Getting your work onto the live site
1. Check bottom-left: you must be on your own branch (step A2.3), never `main`.
2. When a feature works: GitHub repo page > **Compare & pull request** > describe what you built > **Create pull request**.
3. Wait for the green tick (CI: build + security-rules tests). Red cross? Open it, copy the error to your AI (Part B 5b).
4. Green: click **Merge**. The live site updates in about 2 minutes.
5. After a merge, start the next feature on a new branch: switch to `main`, pull, then create `f2-yourname-2`.

**"Missing or insufficient permissions"?** Your collection has no security rule yet, or your account has the wrong role. Don't edit `firestore.rules`. Write in your pull request description: the collection name, who may read it, who may write it, and any limits on the fields. Desmond adds the rule, tests it and tells you when it is live.

## Part D. Rules that save you (vibe-coding best practice)
- **Small steps beat big prompts.** "Build my whole module" = broken code you can't fix.
- **Commit every time something works.** You can always go back.
- **Paste whole files, get whole files.** Most beginner bugs come from pasting a snippet in the wrong place.
- **Paste exact errors.** Never "it doesn't work".
- **Ask "explain this like I'm new"** for any code you will need to present in the video.
- **Never paste passwords or keys** into the AI or the code.
- **Don't accept new packages or a new backend** the AI suggests; say "use only what is in AGENTS.md".
- **Keep your prompt log as you go**; it is a required part of the report (AI Prompt Log and Iterative Refinement).

## Prompt log template (`src/modules/fN/PROMPT_LOG.md`)
```
## 2026-12-28 Build report list screen
Prompt: <what you asked>
Result: <what the AI gave; worked / error>
Refinement: <what you changed in the next prompt and why>
```
