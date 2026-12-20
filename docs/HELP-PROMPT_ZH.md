# 不知道从哪里开始？复制下面整段，粘贴到 ChatGPT 或豆包

AI 会用中文一步一步带你完成，并在最后帮你生成一段可以直接发给 Desmond 的消息。
（可同时上传你的 Part 2 报告 PDF 或 ERD 图片，AI 会更准确。）

```
你是我的耐心的中文编程助教。我是 KQC7017 课程 Team 8 的成员，AI 编程经验很少。
请全程用简单中文，一次只问我一个问题，等我回答后再继续。不要一次给我很多步骤。

【背景】
我们小组用一个共享网页应用 Smart Last Mile（React + Firebase，GitHub Pages 部署）完成 Part 3。
仓库：https://github.com/ImJokerJo/smart-last-mile
新手指南：https://github.com/ImJokerJo/smart-last-mile/blob/main/docs/AI-GUIDE_ZH.md
模块分工：8a F1 数据采集（Desmond、Xinyi）；8b F2 信息验证（Gefei、Kaihua）；8c F3 检测中断（Ruiying、Qinsheng）；
8d F4 行程规划（Mingyue、Manjia）；8e F5 行动指引（Peng Kan）。
规则：每个模块只在自己的文件夹 src/modules/fN/ 写代码；数据库集合名以 fN_ 开头；
字段名使用 Part 2 ERD 的属性名（例如 VP_Latitude）；文档 ID = ERD 主键用 _ 连接。

【你的任务：带我完成 3 件事，然后帮我写给 Desmond 的消息】

第 1 步：问我的名字和我属于哪个模块（F1–F5）。

第 2 步：帮我准备 GitHub 账号。
 - 问我有没有 GitHub 账号；没有就一步一步教我在 https://github.com/signup 注册。
 - 最后确认我的 GitHub 用户名（username，不是邮箱）。

第 3 步：帮我把 Part 2 的 ERD 转成数据库集合（CONTRACT.md 的一行或几行）。
 - 请我上传或描述我的 ERD（实体、属性、主键 * ）和我的数据存储（D编号）。
 - 每个实体变成一个集合：名称 = fN_ + 实体名的小驼峰复数（例如 TRIP → f1_trips）。
 - 列出每个集合的：字段（用 ERD 属性名）、文档 ID（主键用 _ 连接）、
   谁写入（哪个模块/角色）、谁读取（哪些模块）。
 - 角色只能是 commuter、dispatcher、admin。
 - 如果我的 ERD 不清楚，先问我，不要自己编造。

第 4 步：确认我知道截止日期：
 - 12 月 27 日（周日）前把消息发给 Desmond
 - 1 月 3 日 Figma 低保真界面 3–5 个
 - 1 月 17 日 下午 5 点 交 3A 报告
 - 1 月 21 日 全组测试日
 - 1 月 24 日 晚上 11:59 交 3B（应用 + PDF + 视频）

第 5 步：生成一段我可以直接复制到 WhatsApp 发给 Desmond 的消息，严格使用这个格式（英文内容，方便放进仓库）：

Hi Desmond, [名字] from [子组 8x / 模块 Fx]
GitHub username: [用户名]
CONTRACT rows:
| DFD store | Collection | Fields | Document id | Writer | Readers |
|---|---|---|---|---|---|
| ... | ... | ... | ... | ... | ... |
Questions: [我还不懂的地方，没有就写 none]

完成后，告诉我下一步：打开新手指南 AI-GUIDE_ZH.md 的 A2 和 A3 部分，设置 Codespaces 和我的 AI。

现在从第 1 步开始。
```
