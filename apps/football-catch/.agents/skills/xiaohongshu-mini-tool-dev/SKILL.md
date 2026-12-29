---
name: xiaohongshu-mini-tool-dev
description: 开发、迁移、调试和审查小红书小工具，指导 Agent 托管、redapp-cli 接入、扫码预览、送审和审核查询。按官方 Guide 核对付费配置、云存储、排行榜、好友榜、AI 对话、活动邀请、图像处理和发布笔记，处理离线 H5、Worker、CSP 和版本适配。
---

# 小红书小工具开发

## 先查当前专题

以[小工具开发者文档](https://miniapp-sandbox.xiaohongshu.com/minitool/guide)的具体接口页和生效通知为准。每个新任务重新核验相关专题，记录网页链接、实际正文修订号和未验证条件。离线时说明未核验的部分，不用旧口令、缓存包或本地摘要推断最新支持情况。

本仓库和新版脚手架可运行 `pnpm guide` 列出任务与当前专题。按[官方文档索引](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/llms.txt)和[任务指引](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/skill.md)先定位再读正文。先用 `pnpm guide notices --list` 查近期权限及下线通知，用 `pnpm guide core --list` 找核心文档。索引或搜索结果仅用于选文档。

需要搜索时使用中文、方法名或多个关键词，例如 `pnpm guide search 排行榜` 或 `pnpm guide search submitScore`。用查到的专题 ID 批量读取，合并同一任务需要的通知和专题。例子为 `pnpm --silent guide notices api.call api.client-version api.leaderboard --json`。同一任务复用已读正文及 ETag，引用每篇的 `canonical_url` 和 `revision`，缺失时标明。新任务重新查询。

其他项目用当前技能目录的绝对路径替换下方 `<skill-dir>`。命令只在开发机读取官方文档，不放进产物。

```sh
node "<skill-dir>/scripts/guide.mjs" featured
node "<skill-dir>/scripts/guide.mjs" album --json
```

有官方 CLI 也可用 `redminitool docs topics` 和 `redminitool docs get <专题 ID> --json`。只有网页工具时根据 [topics.json](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/topics.json) 读取相应专题全部 `markdown_url`，或查 [llms.txt](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/llms.txt)。

| 任务 | 必读内容与专题 |
|---|---|
| 需求判断、改写 H5、排查白屏 | [容器能力](references/container-capabilities.md)，`migrate` 包含离线改写、H5 跨端适配、资源与禁用项 |
| 付费功能、云存储、排行榜、AI 文本生成、分享、发布笔记 | [平台接口与接入示例](references/native-apis.md)，`featured` 包含赞赏、关闭挽留与付费配置入口 |
| 排行榜与云端存档 | `leaderboard` 查结算、个人名次与上传授权，`cloud` 查本地迁移、跨端同步及共用错误码。9.51+ 仍需探测方法与权限 |
| 好友榜、活动邀请 | `friend-rank` 查作者白名单与玩家授权，`invite` 查普通分享与邀请、新人判定和累计进度。不能用关注状态或强制邀请限制使用 |
| 选图、图像处理与导出 | `image` 查图像创作 FAQ、9.56+ 算法内测、9.59+ 选图示例、保存与发布。`api.post-note` 查 9.62+ 可选作者署名 |
| 其他端能力 | 读同一接口参考、`permissions`、`api.call`、`api.client-version` 和对应方法专题，未知方法查 `api.index` |
| 媒体保存、全屏、游戏与图形 | 按需用 `album`、`fullscreen`、`graphics`，分别覆盖混合媒体、窗口与分享、Worker 与 WebGL 验收 |
| 交付与迁移验收 | [发布检查](references/release-checklist.md)，`ship` 核对 ZIP、首屏、构建、静态资源与权限，另读相关通知 |
| 用 Agent 创作、管理账号下的作品、上传、手机预览与送审 | [Agent 托管指南](references/agent-management.md)，`agent`。先区分咨询、安装与业务操作，按用户授权推进 |

以上任务简称供本项目的 `guide` 脚本使用。使用官方 CLI 时传入真实专题 ID。

## 实现与迁移

1. 明确输入、输出、历史数据和失败时还能完成的操作。区分本地 H5、受版本或资格限制的平台 API、创服侧配置和未开放能力。比如同账号存档可以评估平台云存储，网页不能直连自己的后端。未开放的关键需求说明限制和可行替代，不模拟成功。
2. 已有项目沿用其结构。仓库内用 `pnpm create-minitool <kebab-name>`，独立项目可用 `npx create-xhs-minitool <kebab-name>`。无构建链时参考 [静态模板](templates/starter/index.html)。不要覆盖用户文件。
3. 先保留可见的静态首屏、移动端顶部避让和居中品牌区。按需接入平台方法，版本、SDK、容器、授权和调用结果分别判断。浏览器预览缺 SDK 时给出反馈。用户输入与模型输出用 `textContent` 展示。
4. 数据先恢复再开放编辑，写入串行化。读失败保护旧数据，写失败保留输入。只在明确低版本且确需兼容时使用浏览器存储，历史迁移单独实现。未知版本、无 SDK、拒绝或超额均不能触发浏览器存储回退。
5. 排错先定位最终目录中实际失败的文件、行号与端错误码。白屏查经典脚本、CSP、语法和资源路径。端接口失败查版本、参数、账号开通、上传勾选、用户授权和业务返回值。保留核心交互和可重试状态。

## 审查与交付

```sh
python3 "<skill-dir>/scripts/validate_xhs_tool.py" "<最终提交目录>" --strict --json
```

修复 ERROR，逐条核对 WARNING 和 INFO。静态扫描不能证明权限、存储顺序或设备行为正确。按发布检查报告 ZIP 路径、扫描结果、模拟器和真机实测范围及剩余限制。手动上传遵循创服上传页当次完整改写口令指定的制品与版本。开发、预检和提交发布是不同操作。

修改校验器后运行 `python3 -B "<skill-dir>/scripts/test_validate_xhs_tool.py"`，再用校验器扫描 `templates/starter/` 并检查技能结构。
