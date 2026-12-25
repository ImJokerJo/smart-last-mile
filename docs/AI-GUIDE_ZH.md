# 新手指南：用 ChatGPT 或豆包完成你的模块

适合 AI 编程经验较少的 Team 8 成员。一次性设置约 30 分钟，之后按“每日循环”操作即可。
English: [AI-GUIDE.md](AI-GUIDE.md)

**完全不知道从哪里开始？** 先用 [HELP-PROMPT_ZH.md](HELP-PROMPT_ZH.md)：复制整段到 ChatGPT 或豆包，它会一步步带你，并帮你生成发给 Desmond 的消息。

## 一句话说明
ChatGPT/豆包负责**写**代码；你负责把代码**粘贴**进仓库、在浏览器里**检查**、然后**保存**（commit）。AI 看不到仓库，所以每次都要把需要的文件给它。小步前进，每一步都测试。

---

## A. 一次性设置（30 分钟）

### A1. GitHub（代码存放处）
1. 没有 GitHub 账号就注册一个，把用户名发给 Desmond，他会把你加入 `ImJokerJo/smart-last-mile`。
2. 在邮箱里接受邀请。

### A2. Codespaces（在浏览器里编辑和运行，不用安装任何软件）
1. 打开 https://github.com/ImJokerJo/smart-last-mile
2. 绿色 **Code** 按钮 > **Codespaces** > **Create codespace on main**，浏览器会打开一个 VS Code。
3. **先建自己的分支。** 点左下角的 `main` > **Create new branch** > `f2-yourname`。确认左下角显示的是你的分支，不是 `main`。
4. 在底部终端输入：
   ```
   npm install
   npm run dev
   ```
5. 弹窗提示 “port 5173 is available” > **Open in Browser**，这就是你自己的预览页面。
6. 下次：github.com > 头像 > **Codespaces** > 打开同一个。免费版每月有时长限制，用完请 **Stop**。

### A2b. 你的测试账号
1. 在预览页面打开 **Account** > 填邮箱和一个别处没用过的密码 > **Create account**。新账号一律是 `commuter`。
2. 需要 `dispatcher` 或 `admin` 来测试？把邮箱和需要的角色发给 Desmond，他确认后刷新页面。

### A3a. ChatGPT：建立一个 Project
1. chatgpt.com > 左侧 **New project** > 命名 `Smart Last Mile F2`（换成你的模块）。
2. **Files**：上传 `AGENTS.md`、`CONTRACT.md`（从仓库下载）、你的 **Part 2 用例**、**ERD** 图片和 **Figma 界面** 截图。
3. **Instructions**：粘贴下面的 **设置提示词**。
4. 以后每个新对话都在这个 Project 里开。

### A3b. 豆包：创建智能体
1. doubao.com > **创建智能体** > 命名 `Smart Last Mile F2`。
2. 在 **设定描述** 里粘贴下面的 **设置提示词**。
3. 每次新对话先附上 `AGENTS.md`、`CONTRACT.md`、用例、ERD 和 Figma 图片（智能体不一定记住上次的文件，请重新上传）。

### 设置提示词（原样复制，只改第一行方括号；保持英文，代码和命名更一致）
```
I am [YOUR NAME], building module [F2 Validate Information] in folder src/modules/[f2]/ of the
Smart Last Mile web app (React 18 + Vite + Firebase Auth + Firestore, hosted on GitHub Pages).
I am a beginner. Follow AGENTS.md and CONTRACT.md strictly. Explain things to me in Chinese.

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

## B. 每日循环（每个功能重复一次）

**每天开始前，先拿到团队最新代码。** 在终端输入 `git pull origin main`，再输入 `npm install`。如果 CONTRACT.md 或 AGENTS.md 有更新，请重新上传给你的 AI。

| 步骤 | 你做什么 | 可直接粘贴的提示词 |
|---|---|---|
| 1 规划 | 从 Figma 界面里挑**一个**小功能 | “这是我的 Figma 界面 [图片]。列出最小的实现步骤，先不要写代码。” |
| 2 生成 | 只要第 1 步 | “做第 1 步。当前文件内容：[粘贴整个文件，或写‘新文件’]。” |
| 3 粘贴 | 在 Codespaces 打开/新建 AI 指定的文件，全选、粘贴、保存 | – |
| 4 测试 | 看预览页面（会自动刷新） | – |
| 5a 成功 | 保存进度：左侧 Source Control 图标 > 写说明 “f2: add report list” > **Commit** > **Sync** | – |
| 5b 出错 | 复制**完整**的红色报错（浏览器或终端） | “出现这个错误：[粘贴]。这是文件：[粘贴整个文件]。请修复并解释原因。” |
| 6 记录 | 把提示词和一句结果写进 `src/modules/f2/PROMPT_LOG.md` | – |

**试了 3 次还不行？** 在同一个 Project/智能体里开**新对话**：“总结：我在做 X，试过 Y，错误是 Z，这是文件。”对话太长 AI 会混乱。

## C. 把成果放到正式网站
1. 看左下角：必须在自己的分支上（见 A2 第 3 步），不能是 `main`。
2. 功能可用后：仓库页面 > **Compare & pull request** > 写清楚做了什么 > **Create pull request**。
3. 等绿色勾（CI：构建 + 安全规则测试）。红叉就点开，把错误复制给 AI（B 5b）。
4. 绿色后点 **Merge**，约 2 分钟后正式网站自动更新。
5. 合并之后，下一个功能用新分支：切换到 `main`，拉取最新代码，再新建 `f2-yourname-2`。

**出现 “Missing or insufficient permissions”？** 说明你的 collection 还没有安全规则，或账号角色不对。不要改 `firestore.rules`。请在 pull request 说明里写清楚：collection 名称、谁可以读、谁可以写、字段有什么限制。Desmond 会添加、测试规则，生效后通知你。

## D. 救命规则（vibe coding 最佳实践）
- **小步胜过大提示词。**“帮我做完整个模块” = 你修不好的坏代码。
- **每次能跑就 commit。** 随时可以回退。
- **给整文件，要整文件。** 新手 bug 大多来自把片段贴错位置。
- **粘贴完整报错**，不要只说“不行”。
- 视频里要讲解的代码，请 AI **“用新手能懂的话解释”**。
- **不要把密码或密钥**贴给 AI 或写进代码。
- AI 建议安装新包或换后端时，**拒绝**，回复 “use only what is in AGENTS.md”。
- **边做边写 prompt log**，这是报告必交内容（AI Prompt Log and Iterative Refinement）。

## Prompt log 模板（`src/modules/fN/PROMPT_LOG.md`）
```
## 2026-12-28 Build report list screen
Prompt: <你问了什么>
Result: <AI 给了什么；成功/报错>
Refinement: <下一次提示词改了什么、为什么>
```
