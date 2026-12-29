# {{title}}

{{slogan}}

{{description}}

这是一个用脚手架创建的小红书小工具项目。打开后已经有一个能跑的示例页面（带 logo 和点击计数），你可以在此基础上改成自己的功能。

## 快速开始

```bash
pnpm install   # 第一次先安装依赖（也可用 npm / yarn）
pnpm dev       # 本地预览，浏览器里看效果
```

## 打包上传

功能做好后：

```bash
pnpm build     # 生成 zip
pnpm validate  # 上传前检查（推荐）
```

会生成：

- `xhs-tool/` — 整理好的提交文件夹
- `{{name}}-xhs-tool.zip` — 上传到[创作服务平台](https://creator.xiaohongshu.com/new/red-app) 的压缩包

## 项目里有哪些文件夹

- `src/main.js` — 页面逻辑，你最常改这里
- `src/styles/` — 样式
- `index.html` — 页面入口
- `public/` — 图标、图片等静态资源

## AI 助手指引（可选）

`.agents/skills/` 里放了小红书小工具的开发规范。如果你用 Cursor、Claude Code 等 AI 工具写代码，它会帮你按平台要求来改。

需要[让 Agent 管理小工具](.agents/skills/xiaohongshu-mini-tool-dev/references/agent-management.md)时，在[创作服务平台](https://creator.xiaohongshu.com/new/red-app)进入「用 Agent 创作」，勾选「让 Agent 帮我管理小工具」，把当次完整开发口令发给 Agent。安装验证后按需连接账号，扫码预览本次版本并确认资料后再授权送审。用 `pnpm guide agent` 核对发布配置。仅本地开发无需登录。

## 接入平台能力

运行 `pnpm guide` 获取[开发者文档](https://miniapp-sandbox.xiaohongshu.com/minitool/guide)当前专题目录。`pnpm guide featured` 可查看付费配置入口、云存储、排行榜、AI 文本生成、分享和发布笔记。调用示例见[平台能力](.agents/skills/xiaohongshu-mini-tool-dev/references/native-apis.md)。

不知道专题 ID 时，运行 `pnpm guide search 屏幕常亮` 或 `pnpm guide search submitScore`。运行 `pnpm guide core --list` 查看[官方 llms.txt](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/llms.txt) 列出的核心文档。发布前用 `pnpm guide ship notices` 核对 ZIP、首屏和平台通知。需要向 Agent 提供正文和版本依据时用 `pnpm --silent guide ship notices --json`。

`src/lib/minitool.js` 提供 `hasMiniToolMethods`、`getClientVersion`、`callMiniTool`、`generateText` 和 `contentTop`。先检查版本和方法，实际调用仍需处理失败。

- 用 `pnpm guide cloud` 和 `pnpm guide leaderboard` 查 9.51+ 跨设备存储和公开排行榜。未授权时隐藏入口，提交成绩需勾选用户头像昵称授权。`pnpm guide friend-rank` 查独立好友榜，限白名单作者，9.61 起灰度，9.62 起接入真实成绩。
- `pnpm guide invite` 区分 9.53+ 普通分享和双方 9.61+ 的活动邀请。全屏主动发起，不能以邀请限制使用。2026-12-31 起关注状态查询逐步下线，请移除对其返回值的依赖。
- `pnpm guide image` 查 9.56+ 图像处理内测、9.59+ 相册选图、保存和发布。`postNote` 选用 `mentionAuthor` 时，封装在低于 9.62 或未知版本时省略署名。
- AI 文本生成已向所有小工具开放，发布时须勾选「AI 对话」。如果 Agent 不支持配置，改用创服上传并勾选。付费与赞赏可在创服或具备资格时通过第三方 Agent 配置，首次发布选定免费或付费后不能切换，赞赏回调不能证明购买。
- `src/lib/counter.js` 在 9.46+ 使用容器 Storage，读写 JSON 字符串。未知版本、无 SDK 和读取失败只在当前页面计数。旧浏览器计数仅在确认容器无记录时迁移。
- 运行构建和检查需要 Python 3、zip、zipinfo 和 unzip。手动上传时按当次改写口令使用指定 Skill，按[权限通知](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/notice-permission-check)核对需要勾选的权限，并用同一份 ZIP 在模拟器及真机测试。
