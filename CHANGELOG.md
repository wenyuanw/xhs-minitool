# Changelog

## 0.4.0 - 2026-12-30

### Minor Changes

- 模板新增图像处理、选图、好友榜和活动邀请等 9 个方法，发布笔记可选作者署名，低版本自动省略署名。
- 新增 `pnpm guide image`、`pnpm guide friend-rank` 和 `pnpm guide invite`，可分别查询官方接入说明与使用条件。
- 校验器新增关注状态查询下线警告，更新 AI 对话发布配置、内测权限和媒体保存提示。

## 0.3.0 - 2026-12-24

### Minor Changes

- 脚手架新增 hasMiniToolMethods，可在显示入口前核对客户端版本和所需方法。
- 新增 `pnpm guide leaderboard` 和 `pnpm guide cloud`，同步官网、模板和两套 Skills 的权限、赞赏与托管说明。
- 校验器提示云存储的写入核对、排行榜的双项勾选和赞赏配置。

## 0.2.0 - 2026-12-18

### Minor Changes

- 新版模板提供云存储、排行榜、AI 文本生成、分享和发布笔记的调用示例，并补充付费配置指引。
- 新增 `pnpm guide`，支持按任务、中文和 API 名查询官方文档与变更通知。官网提供 `llms.txt` 和 Agent 托管指南。
- 更新 Vite 兼容配置及 Worker 检查，打包时校验 ZIP 大小、条目、路径和文件完整性。

## 0.1.2 - 2026-07-15

### Patch Changes

- Improve UX
## 0.1.1 - 2026-07-15

### Patch Changes

- Add Skills
All notable changes to `create-xhs-minitool` and related packages
(`xhs-minitool-vite-config`, `xhs-minitool-pack`, `xhs-minitool-validate`) are documented in this file.

## 0.1.0 - 2026-07-15

### Minor Changes

- Initial public release: Vite + vanilla JS scaffold, pack/validate tooling, and `npx create-xhs-minitool`.
