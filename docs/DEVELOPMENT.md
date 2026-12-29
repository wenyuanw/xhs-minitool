# 开发指南

本文档面向维护本 monorepo 的贡献者，说明本地开发、官网构建与 npm 发版流程。使用脚手架创建独立项目的说明见根目录 [README.md](../README.md) 与[官网文档](https://xhs-minitool.wenyuanw.me/docs/getting-started/)。

## 仓库结构

```text
.agents/
  AGENTS.md           # 项目级 Agent 规范（布局等）
  skills/             # Agent skills（规范与 reference）
apps/                 # 各小工具 + website 官网
packages/
  create-minitool        # = create-xhs-minitool
  minitool-vite-config
  minitool-pack
  minitool-validate
```

## 环境要求

- Node `>= 18.17`
- pnpm `>= 9`
- Python 3（校验脚本）
- 系统 `zip` / `zipinfo` / `unzip`
- 部署官网：Cloudflare 账号 + `wrangler login`

## Monorepo 本地开发

```bash
pnpm install
pnpm create-minitool          # 在 apps/<name> 新建工具（workspace 依赖）
pnpm --filter <name> dev
pnpm --filter <name> build
pnpm --filter <name> validate
```

根目录脚本：

| 命令 | 作用 |
|---|---|
| `pnpm dev` | 启动内置示例 `hello-minitool` |
| `pnpm build` | 构建全部小工具（不含网站） |
| `pnpm validate` | 校验全部小工具 |
| `pnpm create-minitool` | 在 monorepo 内新建工具 |
| `pnpm site:dev` | 同步 demos 并启动 Astro 官网 |
| `pnpm site:build` | 构建工具 + 官网 |
| `pnpm site:deploy` | 构建并 `wrangler deploy` |
| `pnpm release:check` | 对各 package 做 pack dry-run |

## 官网

线上：https://xhs-minitool.wenyuanw.me

[`apps/website`](../apps/website) 为 Astro 纯静态站，部署到 Cloudflare Workers Static Assets：

```bash
pnpm site:dev      # http://localhost:4321
pnpm site:deploy     # 需已 wrangler login
```

`sync-demos` 会把各 app 的 `xhs-tool` 同步到 `public/preview/<name>/`，供 `/demos` 与静态预览使用。

## 示例应用

- [`apps/hello-minitool`](../apps/hello-minitool) — 模板脚手架内置示例
- [`apps/shu-emoji`](../apps/shu-emoji) — 薯 Emoji

## 开发规范

- [`.agents/AGENTS.md`](../.agents/AGENTS.md) — 项目级 Agent 规范（顶部避让、Logo/标题居中等布局约定）
- `.agents/skills/minitool-zip-builder/` — zip 产物规范
- `.agents/skills/xiaohongshu-mini-tool-dev/` — 容器能力与审查清单
- [官方 Guide](https://miniapp-sandbox.xiaohongshu.com/minitool/guide) 与[专题目录](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/topics.json) 提供当前正文、通知和接口约束。

### 更新开发工具

在仓库根目录运行 `pnpm guide:check`，对照 [Guide 修订记录](guide-revisions.json) 检查专题目录、索引、任务与安装指引，以及目录和索引中的全部正文。命令列出新增、移除、更新的链接，发现变化时返回非零状态，默认不改文件。正文以实际修订号为准，缺失时比较 ETag。确认变动、同步受影响的实现与说明后，运行 `pnpm guide:check --write` 刷新记录并检查差异。网络失败或缺少版本标识时不写入。此检查独立于离线测试和网站构建。

```sh
pnpm guide                             # 实时专题目录
pnpm guide featured                    # 重点能力、赞赏与内测条件
pnpm guide leaderboard                 # 结算、周期、排名和权限
pnpm guide friend-rank                 # 好友榜内测、平台榜单与授权
pnpm guide invite                      # api.share 下的普通分享与活动邀请
pnpm guide image                       # 选图、图像处理、导出与图像创作 FAQ
pnpm guide cloud                       # 本地迁移、跨端合并与错误码
pnpm guide search submitScore          # 用当前 API 清单反查方法名
pnpm guide core --list                 # 只列官方索引中的核心文档
pnpm --silent guide ship notices --json  # 正文、修订号、ETag 及网页链接
pnpm guide agent-workflow agent-setup  # 第三方 Agent 管理范围及通用开发配置
pnpm guide permissions h5.zip worker   # 指定任务与当前修订
pnpm skills:sync                       # 刷新仓库内维护的副本
pnpm test:tools                        # 平台调用、校验器回归与副本一致性检查
```

每个新任务按当前目录取回所需专题，包含同专题的下线通知。记录正文的修订号与链接，读取失败时标记未核验。不要把下载包、旧口令或本地摘要当成最新官方规范。使用官方 CLI 可按[安装说明](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/agent-setup)配置，npm 包要求 Node.js 20+，Git 安装通道需 Git 和 Node.js 22.20.0+。手动上传遵循上传页当次指引。

第三方 Agent 托管按[管理指南](../.agents/skills/xiaohongshu-mini-tool-dev/references/agent-management.md)使用创服当次下发的 `redapp-cli`。开发端 `redminitool` 的预检可用性与管理端 `redapp` 分开验证。维护指南时编辑开发技能的 `references/agent-management.md`，运行 `pnpm skills:sync` 分发到打包技能、示例和模板，并核对网站的 `/docs/agent-management/`。

查询脚本从官方 `topics.json` 获取专题映射，从 `llms.txt` 获取核心分组和通知，搜索方法名时读取当前 API 速查表。任务简称和补充关键词统一维护在开发技能的 `scripts/guide-tasks.mjs`。仅在示例中出现的 `chooseMedia` 和旧接口名可用于推荐任务，不补写到官方方法表。官网构建时从这份配置和四篇 Skill 参考文档生成 `/llms.txt` 与 `/docs/*.md`，无需在线抓取。不要把官方正文快照提交为本地规则。修改查询逻辑后运行 `pnpm skills:sync`、`pnpm test:tools`，另用真实索引核对命令。

- 开发技能的 `references/native-apis.md` 和 `container-capabilities.md` 是两份能力说明的维护源。打包技能中的 `jsbridge-api.md` 和 `device-capabilities.md` 由同步命令生成。
- 校验器及回归测试修改 `packages/minitool-validate/scripts/`。两版 ZIP 审计修改根打包技能的 `scripts/`。同步命令会刷新打包器的 Node 审计脚本、脚手架和已有示例中的两套技能。删除废弃文件时也要检查各副本，脚本不删除额外文件。
- 版本和方法探测维护在 `shared/mini-client.js`，会同步到模板和示例。模板平台方法维护在 `packages/create-minitool/template/src/lib/minitool.js`，计数存储维护在同目录的 `counter.js`，同步到 hello-minitool。平台接口或开放范围变更时，同时更新使用说明、官网「容器约束」「官方资源」和回归测试。
- 用 `pnpm site:build` 和 `pnpm validate` 检查示例与文档。官方 CLI 开放上传预检时可用 `redminitool upload --file ./tool.zip --type pkg --dry-run --json` 做官方本地预检。实测 0.2.2 返回 `CAPABILITY_DISABLED`。此时使用打包技能内的 ZIP 审计脚本，并标明官方预检未完成。静态检查与真机测试分别报告。

## 发版（版本 + Changelog + npm）

四个工具包**同版本**发布。发布前自检：

```bash
pnpm release:check
```

推荐流程：

```bash
# 1) bump 版本并写入 CHANGELOG（可选自动 commit / tag）
pnpm release prepare patch -m "Fix phone preview height" --commit --tag

# 2) 推到 GitHub
git push && git push --tags

# 3) 按依赖顺序发布到 npm（需已 npm login / token；2FA 时加 --otp）
pnpm release publish --otp=123456
```

一条龙（本地准备 + 发布）：

```bash
pnpm release patch -m "Fix phone preview height" --commit --tag --publish --otp=123456
```

也可用 `minor` / `major` 代替 `patch`。说明文字会写入 [CHANGELOG.md](../CHANGELOG.md)。
