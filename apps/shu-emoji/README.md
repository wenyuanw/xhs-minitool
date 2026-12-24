# 薯 Emoji

离线可用的小红书 emoji 含义与用法查询小工具。

**Slogan**：让你的小红书笔记表情，更懂小红书

## 功能

- 正向查询：粘贴 / 输入 emoji 查看详情
- 反向查询：中文关键词模糊搜索
- 五类分类浏览（强调装饰 / 情感表达 / 种草推荐 / 视觉美化 / 符号标记）
- 本机收藏优先。在「我的收藏」点击「立即同步」，按每个表情的最近操作合并当前账号的云端和本机记录，同一时间取消优先。另一台设备也需点一次同步。需要小红书 9.51+ 和平台云存储，搜索与浏览历史不参与同步。详见[验收步骤](../../docs/platform-preview.md)。
- 最近使用（最多 20 条，首页展示 8 条）
- 搜索历史

## 小红书小工具提交包

在 monorepo 根目录：

```bash
pnpm install
pnpm --filter shu-emoji build
```

产物（位于本目录）：

- 目录：`xhs-tool/`（单 HTML 入口、相对路径、无 PWA / Service Worker）
- 压缩包：`shu-emoji-xhs-tool.zip`（`index.html` 在 zip 根目录）

校验：

```bash
pnpm --filter shu-emoji validate
```

上传时使用 `shu-emoji-xhs-tool.zip`（或等价地上传 `xhs-tool/` 目录内容）。

## 本地开发

```bash
pnpm --filter shu-emoji dev
```

或在 monorepo 根执行 `pnpm dev`。

## 技术说明

| 项 | 说明 |
|---|---|
| 框架 | Vite + 原生 JS |
| 路由 | Hash Router（`#/`） |
| 数据 | `src/data/emojis.json`（打包进 JS） |
| 存储 | 容器 Storage 的 `shu-emoji-v1`，保存收藏、最近使用和搜索记录 |
| 字体 | 包内 `ZCOOLKuaiLe-ui.woff2` |
| 提交目录 | `xhs-tool/` |
| 共享构建 | `xhs-minitool-vite-config` / `xhs-minitool-pack` / `xhs-minitool-validate` |

## 存储迁移

9.46+ 优先读取 `shu-emoji-v1` 的 JSON 数据。仅当原生记录为空时检查旧版 IndexedDB 的 `shu-emoji-db`，按 `favorites`、`recent`、`searchHistory` 三张表恢复数据，回读确认后只移除匹配的旧记录。明确的低版本客户端保留原有兼容路径。普通浏览器、版本未知或读取异常时仅保留本次操作。详见[真机验证步骤](../../docs/storage-preview.md)。

## 提交包说明

小红书规范见仓库 `.agents/skills/` 与官方小工具指南。

## 更新界面字体

编辑界面文字或表情数据后，使用装有 `fonttools` 和 `brotli` 的 Python 环境运行 `python3 apps/shu-emoji/scripts/subset_font.py`。脚本保留完整字体原件，生成含当前文案和数据用字的 WOFF2 子集。用户输入的其他字符由系统字体补齐。字体授权见 [OFL](src/assets/fonts/OFL.txt)。
