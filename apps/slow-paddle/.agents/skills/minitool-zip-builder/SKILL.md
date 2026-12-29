---
name: minitool-zip-builder
description: 构建和审查小红书小工具离线 H5 ZIP。用于检查入口、资源、经典 Worker、平台 JS API、兼容性、体积、权限、上传预检和 Agent 托管交付。
metadata:
  capabilities_verified_at: "2026-12-30"
  source: "https://miniapp-sandbox.xiaohongshu.com/minitool/guide"
---

# 小工具 ZIP 构建

这是仓库维护的开发技能。每次任务按[官方 Guide](https://miniapp-sandbox.xiaohongshu.com/minitool/guide)重新核对涉及的规则。用 `pnpm guide h5.zip resource-rules permissions`，或从[专题目录](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/topics.json)读取对应的 `markdown_url` 与通知。按实际修订号和网页链接记录依据。手动上传遵循上传页当前完整口令和指定版本，勿复用历史下载地址或口令。

提交前从[官方 llms.txt](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/llms.txt)检查新增通知和核心文档。带新版脚本的项目用 `pnpm guide ship notices --list` 查目录，去掉 `--list` 批量读取正文。用 `pnpm guide search 方法名` 找接口，按需读取目标专题。需要结构化验收依据时用 `pnpm --silent guide ship notices --json`，同一任务内复用实际正文、修订号和 ETag。

1. 先看[目录与打包](references/zip-artifact-spec.md)和[容器边界](references/device-capabilities.md)。保留静态首屏，入口 HTML、经典 JS 和关键 CSS 放在根 `assets/` 之外。完整打包，按 `asset-hosting` 处理可延后资源和加载失败。
2. 涉及付费、云存储、排行榜、AI 文本生成、分享、发布笔记及其他平台能力时，读[接入说明](references/jsbridge-api.md)和相关官方专题。用 `pnpm guide image` 查图像创作和处理，`friend-rank` 查好友榜，`invite` 查活动邀请。AI 对话无需申请，发布须勾选。付费与赞赏按账号资格配置。核对版本、权限、返回值和降级，移除对关注状态的依赖。
3. 按[JS](references/js-compatibility.md)、[CSS](references/css-compatibility.md)和[跨端适配](references/cross-platform-h5.md)检查最终产物。系统为 Android 10+、iOS 18.4+，Android 仍需 ES2017 与 Chrome / WebView 61。宿主按钮按实测避让，品牌头居中。
4. 按[性能与审计](references/performance-budget.md)检查启动、资源预算、图形降级和 ZIP。工作区项目运行 `pnpm build` 与 `pnpm validate`。官方 CLI 开放上传预检时可再执行 `redminitool upload --file ./tool.zip --type pkg --dry-run --json` 做本地预检。若返回 `CAPABILITY_DISABLED`，按上面的本地审计路径验收，注明官方预检未执行。
5. 用同一份 ZIP 验证无 SDK、断网、取消与拒绝授权，记录模拟器和 Android、iOS 真机覆盖范围。报告大小、条目、检查结果和未验证条件。静态检查不代表真机或审核通过。

用户提到创服管理口令、委托上传、手机预览或送审时，先读[Agent 托管指南](references/agent-management.md)。管理操作由创服口令中的 `redapp-cli` 执行。仅要求打包时交付 ZIP 和摘要，不触发安装、登录或远端操作。
