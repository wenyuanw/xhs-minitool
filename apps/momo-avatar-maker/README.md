# momo 风格头像生成器

DIY 你的 momo 风格头像

离线可用的 momo 风格头像生成器，可随机生成，也可逐项调整配色

编辑和生成均在本机完成，不写入浏览器存储。支持[保存媒体到相册](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-save-media)的客户端可点「保存到相册」，其他环境保留长按图片保存。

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
- `momo-avatar-maker-xhs-tool.zip` — 上传到[创作服务平台](https://creator.xiaohongshu.com/new/red-app) 的压缩包

## 项目里有哪些文件夹

- `src/main.js` — 页面逻辑，你最常改这里
- `src/styles/` — 样式
- `index.html` — 页面入口
- `public/` — 图标、图片等静态资源

## AI 助手指引（可选）

`.agents/skills/` 里放了小红书小工具的开发规范。如果你用 Cursor、Claude Code 等 AI 工具写代码，它会帮你按平台要求来改。

## 更多说明

- 平台能做什么 / 不能做什么：看项目里的 `.agents/skills/xiaohongshu-mini-tool-dev/`
- [官方开发者文档与能力清单](https://miniapp-sandbox.xiaohongshu.com/minitool/guide)：保存图片、发笔记、Storage API 与版本限制
- [脚手架使用文档](https://xhs-minitool.wenyuanw.me/docs/getting-started/)
