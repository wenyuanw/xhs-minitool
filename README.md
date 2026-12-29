# XHS MiniTool

帮你从零开始做小红书小工具：一条命令创建项目，在电脑上写好页面，打包成 zip 上传到[创作服务平台](https://creator.xiaohongshu.com/new/red-app)即可。

小红书小工具是放在 App 里运行的**离线小网页**。页面、脚本、样式和图片都打进同一个 zip，网页不能直连外网，云存储、AI 等服务通过平台开放的接口使用。本仓库同时提供：

- 脚手架 `create-xhs-minitool`：独立项目的创建入口
- 打包与校验工具：把 Vite 产物整理成容器能加载的 zip
- `apps/` 里的示例小工具，以及文档站 [xhs-minitool.wenyuanw.me](https://xhs-minitool.wenyuanw.me)

- 官网（文档 + 示例）：https://xhs-minitool.wenyuanw.me
- 脚手架 npm：https://www.npmjs.com/package/create-xhs-minitool
- 源码：https://github.com/wenyuanw/xhs-minitool

## 三步上手

**1. 创建项目**（需要先安装 [Node.js](https://nodejs.org/) 18.17+）

```bash
npx create-xhs-minitool@latest          # 按提示输入文件夹名
npx create-xhs-minitool@latest my-tool  # 或直接指定名称
```

**2. 本地开发预览**

```bash
cd my-tool
pnpm install   # 也可用 npm / yarn
pnpm dev       # 在浏览器里预览，改代码会自动刷新
```

如果 pnpm 提示 `ERR_PNPM_IGNORED_BUILDS` 并列出 `esbuild`，先用 `pnpm why esbuild` 确认它由 Vite 引入。信任该版本后，运行 [`pnpm approve-builds`](https://pnpm.io/cli/approve-builds)，只选 `esbuild`，再运行 `pnpm install`。这项选择只针对当前项目。

**3. 打包上传**

```bash
pnpm build     # 生成可上传的 zip
pnpm validate  # 上传前检查（推荐）
```

构建完成后，把 `<项目名>-xhs-tool.zip` 上传到创作服务平台。浏览器预览只用于开发；平台能力需要在小红书容器里验证。

![上传后的预览效果](docs/creator-platform-preview.png)

创建时只需输入文件夹名。标题、介绍默认跟名称走，主题色默认是小红书红 `#FF2442`，之后可以在项目里改。

## 用 AI 写第一个工具

新建项目里带了 `.agents/skills/`。把下面这段话交给 Cursor、Claude Code 等助手，把括号里的功能换成你的需求即可：

```text
我想做一个小红书小工具，功能是【在这里描述功能，例如：番茄钟计时器】。

请按以下步骤帮我完成：
1. 运行 npx create-xhs-minitool@latest 创建项目（文件夹名用 kebab-case）
2. 阅读 .agents/skills/，从 https://miniapp-sandbox.xiaohongshu.com/minitool/guide/llms.txt 查找并阅读相关专题正文和最新通知
3. 实现离线 H5 和所需平台能力，核对版本、权限和失败时的处理
4. 执行 pnpm build 打包，并执行 pnpm validate 检查
5. 告诉我 ZIP 文件路径和校验结果。这次只在本地开发和打包，不登录或上传。
```

### 让 Agent 管理小工具

1. 登录[创作服务平台](https://creator.xiaohongshu.com/new/red-app)，进入 **Builder Hub → 小工具 → 用 Agent 创作**，勾选「让 Agent 帮我管理小工具」。把当次完整开发口令发给打开了项目的 Agent。
2. 核对负责开发打包的 `minitool-zip-builder` 和负责作品管理的 `redapp-cli`。同意登录后用小红书 App 扫描授权二维码，按提示输入授权码并确认账号。
3. 描述需求。构建、校验后允许 Agent 上传本次代码包用于预览，扫描新的预览二维码体验。修改后重新预览。
4. 核对提审资料、所需权限、高级能力（AI 对话能力、排行榜）、付费模式与价格（首次发布后不可切换）及赞赏赠言，明确告知 Agent「本次预览通过，可以送审」。提交后可在创服查看配置，保留作品 ID 和版本，后续可查询审核与发布状态。

详见[托管操作指南](.agents/skills/xiaohongshu-mini-tool-dev/references/agent-management.md)。运行 `pnpm guide agent` 核对第三方 Agent 指南、权限与高级能力。提审时按账号资格设置付费与赞赏，按实际使用情况勾选 AI 对话和排行榜。具体选项以当次 `redapp config --source thirdAgent --agent` 返回及创服为准。

## 创建后的项目

```text
my-tool/
  index.html          # 唯一页面入口
  src/main.js         # 页面逻辑，通常从这里改
  src/styles/         # 样式
  public/             # 图标、图片等静态资源
  vite.config.js      # 已接好共享构建配置
  .agents/skills/     # 容器规范，给人和 AI 助手读
```

`pnpm build` 会在项目目录生成：

| 产物 | 用途 |
|---|---|
| `xhs-tool/` | 整理好的提交目录，根上只有一个 `index.html` |
| `<项目名>-xhs-tool.zip` | 上传到创作服务平台的压缩包 |

## 脚手架里有什么

你不用自己配环境，项目里已经准备好了：

| 包 | npm 名 | 帮你做什么 |
|---|---|---|
| 创建项目 | [`create-xhs-minitool`](https://www.npmjs.com/package/create-xhs-minitool) | 生成 Vite + 原生 JS 项目 |
| 构建 | `xhs-minitool-vite-config` | 编译成相对路径、IIFE，目标为 ES2017 / Chrome 61 |
| 打包 | `xhs-minitool-pack` | 整理 `xhs-tool/` 并打成 zip |
| 校验 | `xhs-minitool-validate` | 上传前扫描常见兼容问题 |

四个包同版本发布，当前为 **0.3.0**。变更记录见 [CHANGELOG.md](CHANGELOG.md)。

## 仓库里的示例

不确定小工具长什么样，可以先看[在线 demo](https://xhs-minitool.wenyuanw.me/demos/)，或在本仓库克隆后单独启动：

| 目录 | 名称 | 做什么 | 本地预览 |
|---|---|---|---|
| `apps/hello-minitool` | 你好小工具 | 脚手架同款起步页 | `pnpm dev` |
| `apps/shu-emoji` | 薯 Emoji | 查表情含义、分类和跨设备同步收藏 | `pnpm dev:shu-emoji` |
| `apps/gegetu` | 格格图 | 最多 12 张图拼成一张，配文发笔记 | `pnpm dev:gegetu` |
| `apps/momo-avatar-maker` | 炫彩 momo | 模板或上传图片做头像 | `pnpm dev:momo-avatar-maker` |
| `apps/sony-shutter` | 快门查询 | 本地解析索尼、尼康照片的快门次数 | `pnpm dev:sony-shutter` |
| `apps/football-catch` | 绿茵门神 | 30 秒接球与单局得分榜 | `pnpm dev:football-catch` |
| `apps/slow-paddle` | 慢桨 | 挑战漂流距离榜、收集与发明信片 | `pnpm dev:slow-paddle` |

各示例的玩法和打包说明写在对应目录的 `README.md`。新项目请参考 `hello-minitool` 的 Storage 写法。格格图、慢桨、薯 Emoji 和绿茵门神在确认容器存储中没有记录时才尝试迁移旧数据。普通浏览器预览只保留本次操作。详见[本机存档检查](docs/storage-preview.md)和[排行榜与云同步验收](docs/platform-preview.md)。

## 平台能力与版本

在仓库或新版模板里运行 `pnpm guide featured`，从[官方新文档站](https://miniapp-sandbox.xiaohongshu.com/minitool/guide)读取专题和通知。用 `pnpm guide leaderboard` 查游戏结算与排名，`pnpm guide cloud` 查跨设备存档与迁移。运行 `pnpm guide` 查看全部专题，`pnpm guide api.save-media worker` 可单独查阅指定能力。查询只在开发机执行，构建和小工具运行均不依赖文档站。

```bash
pnpm guide search 排行榜             # 用中文查功能
pnpm guide search submitScore        # 用 API 方法名反查专题
pnpm guide image                     # 选图、图像处理、导出和发布
pnpm guide friend-rank               # 好友榜白名单与授权
pnpm guide invite                    # 普通分享、活动邀请与进度
pnpm guide core --list               # 从官方 llms.txt 查看核心文档
pnpm guide notices                   # 读取当前权限及接口变更通知
pnpm guide api.leaderboard api.call api.client-version
pnpm --silent guide ship notices --json > /tmp/minitool-guide.json
```

搜索词只在本地匹配，查询会读取[官方索引](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/llms.txt)、专题目录和 API 一览。按任务也可选 `migrate`、`api`、`album`、`fullscreen`、`graphics`、`agent` 等。多个任务共用的正文只取一次。查看目录加 `--list`，完整 JSON 包含每篇正文、网页链接、修订号和 ETag。查询失败时不会返回半份成功结果。

官网提供[项目 llms.txt](https://xhs-minitool.wenyuanw.me/llms.txt) 和[任务命令选择器](https://xhs-minitool.wenyuanw.me/docs/official-resources/)。本地运行 `pnpm site:dev` 后也可在对应路径查看。

| 能力 | 如何接入 | 关键条件 |
|---|---|---|
| [付费功能](https://agree.xiaohongshu.com/h5/terms/ZXXY20260630004/-1) | 创服或具备资格时通过第三方 Agent 配置 | 首次发布选定免费或付费后不能互换，赞赏开通条件与创服一致。没有公开的 H5 下单或查单接口，赞赏不能用于解锁 |
| [云存储](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-cloud-storage) | 同账号跨设备恢复，增删改查 | 9.51+，写入逐项确认，结果未知先查再处理 |
| [排行榜](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-leaderboard) | 提交分数、查榜单和个人名次 | 9.51+，提交成绩需勾选用户头像昵称授权 |
| [好友榜（内测）](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-friend-rank) | `setImRankData` 写分，`getImRankList` 打开平台榜单 | 限白名单作者。9.61 起灰度，9.62 起接入真实成绩。查看需登录和 `friendScore` 授权，不返回好友资料 |
| [AI 文本生成](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-ai) | `window.xhs.AI` 非流式生成文本 | 所有小工具均可使用，无需申请。仅 App 容器有效。发布时勾选「AI 对话」，Agent 不支持配置时改用创服 |
| [分享](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-share) | `share` 分享卡片或图片 | 9.53+ 全屏容器，成功回调无法证明已送达 |
| [活动邀请](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-invite) | `shareWithInvite` 发起邀请，`getShareEntryResult` 识别进入方式，`getMyInviteStats` 查进度 | 双方 9.61+，登录后全屏主动发起。每人每工具每天最多完成 5 次，不得强制邀请 |
| [图像处理（内测）](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-image-processing) | `prepareAlgorithm` → `runAlgorithm` → `releaseAlgorithm` | 9.56+ 本地图片，支持抠图、姿态、人脸和宠物识别等 7 种效果。示例中的 `chooseMedia` 选图另需 9.59+ |
| [发布笔记](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-post-note) | `postNote` 携带图片、视频或实况 | `live_photo_resources` 与 `pageType` 要求 9.43+。9.62+ 可用顶层 `mentionAuthor` 追加作者署名，由用户完成发布 |

仓库模板的 [minitool.js](packages/create-minitool/template/src/lib/minitool.js) 提供版本判断、平台方法调用、AI 文本生成和顶部避让。`callMiniTool` 在低版本或版本未知时省略可选署名并保留原有发布流程。[接入示例](.agents/skills/xiaohongshu-mini-tool-dev/references/native-apis.md) 还覆盖批量保存媒体、文件系统、评论、定位、振动、陀螺仪、屏幕常亮及赞赏。导出无声、草稿失败或实况变静图可查[图像创作 FAQ](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/image-creation-faq)。

### 开发与发布边界

- 系统要求 Android 10+、iOS 18.4+。Android 仍按 ES2017 与 Chrome / WebView 61 编译。9.53+ 支持每页一个包内经典 [Dedicated Worker](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/capability-worker)。网页不能使用外部请求、WASM、SharedWorker、Service Worker、动态代码或 iframe。
- 9.46+ 的 [Storage](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-storage) 只写 JSON 字符串。浏览器存储仅用于明确低版本必要兼容或历史迁移。版本未知、缺 SDK 或调用失败时保留内存状态并提示。
- [ZIP](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/h5-zip) 最多 10 MiB，解压最多 30 MiB，最多 2000 个条目。入口 JS 和 CSS 放在根 `assets/` 外。平台管理的延后素材仍需完整上传，离线取回失败要能降级。
- 按[作者关注功能调整公告](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/notice-follow-popup-retirement)，关注弹窗已下线，关注状态查询自 2026-12-31 起逐步下线。兼容调用将统一返回「已关注」，请移除依赖该状态的判断。右上角「更多」仍可关注作者。
- 按[权限升级通知](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/notice-permission-check)，2026-12-22 起已上线作品同样受权限校验。核对相机、麦克风、头像昵称等权限，补勾后重新提审，发布更新再验证。手动上传按平台当次口令使用指定制品。

## 文档

- [快速开始](https://xhs-minitool.wenyuanw.me/docs/getting-started/) — 从零创建第一个项目
- [项目结构](https://xhs-minitool.wenyuanw.me/docs/project-structure/) — 文件夹和命令说明
- [打包与校验](https://xhs-minitool.wenyuanw.me/docs/packaging/) — zip 怎么打、怎么检查
- [容器约束](https://xhs-minitool.wenyuanw.me/docs/container-limits/) — 哪些功能能做、不能做
- [官方资源](https://xhs-minitool.wenyuanw.me/docs/official-resources/) — 小红书平台官方说明

## 参与开发

克隆本仓库需要 Node `>= 18.17`、pnpm `>= 9`，以及系统里的 `zip` / `zipinfo` / `unzip`。校验脚本还需要 Python 3。

```bash
pnpm install
pnpm --filter shu-emoji dev       # 开发某一个示例
pnpm create-minitool              # 在 apps/<name> 新建工具
pnpm build                        # 构建全部小工具（不含官网）
pnpm validate
pnpm guide:check                  # 联网比较官方文档修订，列出变更链接
pnpm site:dev                     # 文档站，http://localhost:4321
```

```text
apps/          示例小工具与 Astro 官网
packages/      脚手架、Vite 配置、打包、校验
.agents/       布局约定与容器开发技能
docs/          贡献者说明与截图
```

发版、部署官网、技能同步见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

## License

[MIT](LICENSE)
