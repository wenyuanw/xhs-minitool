# 让 Agent 管理小红书小工具

先看用户要完成哪一步。只咨询流程或转贴口令作参考时，只提供指南。开发打包、安装、账号授权、上传、预览、送审和改资料各有范围。已明确的授权无需重复索取。

## 1. 取得当次口令，核对两个 Skill

按[第三方 AI 工具开发指南](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/container-runtime)核对当前限制。可在开发机运行 `pnpm guide agent` 查看第三方 Agent 指南、权限与高级能力专题。第三方 Agent 提审（`submit`）可设置付费模式与价格、开启赞赏与赠言，以及勾选「AI 对话」和「排行榜」。按实际用途选择，具体选项以当次 `redapp config --source thirdAgent --agent` 返回及创服规则为准。

- 在[创作服务平台](https://creator.xiaohongshu.com/new/red-app)打开 **Builder Hub → 小工具 → 用 Agent 创作**，勾选 **让 Agent 帮我管理小工具**，点击 **复制开发口令**，把完整口令发给当前 Agent。缺少指定制品时回到这里获取，勿拼接历史口令。
- `minitool-zip-builder` 负责开发、校验、修复和打包，`redapp-cli` 负责管理，调用 `redapp`。仓库同名打包技能供日常开发，单独核验口令指定的官方版本及路径。保留项目中的维护副本，不将下载包覆盖到仓库源码或放入 ZIP。
- [通用开发接入](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/agent-setup)的 `redminitool setup` 用于配置开发项目。它的版本和上传预检结果都不能说明管理端已就绪。只需手动上传时按上传页当次改写口令操作，无需连接管理账号。

### 用户要求安装时

1. 识别当前 Agent、系统、已有安装及原生安装工具。按当次口令区分工作区临时校验和 Skill 安装。只为当前 Agent 安装，优先用户级，只有项目级可用时按该产品规则处理。不支持自定义 Skill 时说明限制和可用入口。
2. 下载到临时目录，无扩展名也检查实际 ZIP 格式。解压前检查全部条目，拒绝绝对路径、盘符、越界路径等风险，忽略隐藏项、系统元数据和链接。核对两个 `SKILL.md` 的名称，按原结构保留脚本、引用和 agents 等目录。相同内容跳过，更新前把不同版本备份到技能发现目录外并保留恢复路径。
3. 检查 `<技能目录>/redapp-cli/SKILL.md`、`scripts/ensure-cli.mjs` 和引用文件，避免重复嵌套。读取两份 Skill 及任务相关文档。使用原生列表、刷新或发现机制核实加载状态。需要新会话时说明，分别报告文件安装、当前会话加载及 CLI 验证结果。
4. 检查 Node.js 和 npm。缺少时说明安装范围与权限，获准后再安装。仅为当前进程设置用户可写的 npm prefix/cache 和对应 PATH。按默认口令执行 `node "<技能目录>/redapp-cli/scripts/ensure-cli.mjs"`，它可能安装或更新 CLI。只有 `CLI_VERSION_JSON.status` 为 `current`、`installed` 或 `updated` 才继续，记录实际版本和环境。失败报告原始错误，停止管理操作，不切换版本线、源码或其他 CLI 兜底。
5. 用中文报告 Agent、两个技能的实际路径、验证结果、恢复路径（如有）和调用示例，例如“用 $redapp-cli 查看我的小工具审核进度”。按口令询问是否需要登录授权，未获授权不发起登录，也不调用可能触发登录的业务命令。

## 2. 连接小红书账号

执行管理命令前按已安装的 `redapp-cli/SKILL.md` 运行版本检查，核对其 `references/operations.md`。所有 `redapp` 命令带 `--agent`，保持口令指定的环境。用户同意后可复用同环境登录，或执行 `redapp login --agent`，再用 `redapp whoami --agent` 核对账号（默认环境示例）。

按实际 `PROMPT` 展示本次登录二维码，不能展示时提供返回的授权链接和授权码，由用户在小红书 App 内确认。保留原进程等待，勿重复发起登录。不要索取密码、Cookie 或令牌，不把授权信息写入仓库或公开图床。仅登录到此为止。

## 3. 开发、上传并扫码预览

- 先构建、校验并报告 ZIP 路径与摘要。只需本地调试时按管理技能的 `references/dev.md` 处理模拟器。只需上传文件时交付上传回执，不继续创建预览或送审。
- 涉及远端管理时先读该技能的 `references/workflows.md`、`form-limits.md` 和 `session.md`。完整预览或送审先用 `config` 核对实际来源、类目与权限。更新已有作品先用 `list`、`status`、`history` 核对 appId 和版本。使用实际分配的 `--source`，文件 `upload` 不传该参数。
- 写入操作（`upload`、`preview`、`submit`、`edit`）逐项先 `--dry-run`，核对 `RESULT_JSON.plan` 中的账号、环境、目标和输入。该动作获准后用对应计划的 `--confirm "<planHash>"` 执行，`submit` 还须先满足第 4 步的手机预览和资料确认要求。输入变化重新预检。进度 100% 仍需核对最终 `RESULT_JSON`。遇到 `OUTCOME_UNKNOWN` 先查远端，无法确定时不要重复写入。
- 手机预览需要上传代码包。用回执中的 fileId、md5 生成预览，单独预览无需索取完整送审资料。用 `preview` 的 `--qr-out` 交付可扫码的预览二维码及预览链接。二维码展示失败时先复用已有链接恢复二维码。登录扫码、模拟器运行都不能代替手机预览。

### 预览前核对能力与价格

按创服管理 Skill 的 `references/workflows.md` 和当次 `config` 核实，以下字段按 redapp-cli 1.0.7 整理。用 `redapp config --source thirdAgent --agent` 查询第三方 Agent 来源时不传 appId。此结果只说明账号可选项，已有作品还要核对原配置。

- 追踪实际调用，区分未用、已用、待确认。向用户说明本次免费、付费价格或沿用原设置，并列出需要的高级能力与权限。以下配置用于 `submit`，不要塞进 `preview` 或 `edit`。
- 高级能力（「AI 对话能力」与「排行榜」）可单独或同时勾选；数组始终传完整选择，去重并保留其他选择，勿用空数组占位。
  - **排行榜**：核对 `advancedAbilityOptions` 的可见选项及 `authorizations`，把 `apiCloudStore` 同时合并到 `advancedAbilities` 与 `authorizations`，去重并保留相册等其他权限，并向用户说明榜单展示身份需要「用户头像和昵称」权限。仅使用云存储无需据此申请头像昵称。
  - [AI 对话](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-ai)已向所有小工具开放，无需申请。代码调用 `window.xhs.AI` 且 `advancedAbilityOptions` 包含 `ai_chat` 时，把 `ai_chat` 合并到 `advancedAbilities`。若当前 Agent 不支持该配置，改用创服上传并在「高级能力」勾选「AI 对话」。遇到 `AI_NOT_ALLOWED` 时检查已发布版本。
  - [好友榜](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-friend-rank)独立于公开排行榜。单独核对作者白名单与玩家 `friendScore` 授权，不据此推断提审字段或申请普通排行榜权限。
- **付费**：开通条件与创服一致，`configs.canSetPaid` 为字符串 `"true"` 才考虑付费，核对 `minPrice`、`maxPrice` 与原模式。`paySetting` 使用 `payMode: 0` 表示免费，付费使用 `payMode: 1` 和元数字符串 `price`（正数，最多一位小数）。首次发布时免费、付费模式一旦选定，发布后不能切换，提审前须向用户明确确认；原作品改价可填 `priceChangeReason`。不擅自改价或切换模式。
- **赞赏**：开通条件与创服一致，`configs.canSetReward` 为字符串 `"true"` 时核对 `rewardAbility.rewardEnabled` 和 `rewardMessage`。赠言最多 15 个 Unicode 码点，有更低的 `configs.rewardMessageMaxLength` 时采用更低值，不含空白或表情。开启时不能显式填空串。更新沿用原值时省略赠言，空串会清空。未获授权不更改付费或赞赏。

## 4. 确认资料、提交审核与跟踪

1. 按当前表单核对名称、简介（各最多 14 个字符）、图标（1:1，最多 5 MiB）、封面（3:4，最多 10 MiB）、版本、类目、实际需要的权限、高级能力（AI 对话能力、排行榜）、付费模式与价格（首次发布后不可切换）及赞赏开关与赠言。新建不填 appId，更新核对已选 appId 和未使用的新版本号。单独修改基础资料走 `edit`，先核对需要保留的字段。
2. 向用户展示资料摘要，取得**本次手机预览明确通过**和**送审授权**后才可确认 `submit`。“已扫码”、生成二维码或仅授权上传均不足。包、资料、账号、环境、来源或目标变化须重新预览并确认。无法交付可扫码的二维码时停在预览阶段。
3. 回执 `submitted` 表示已送审。报告 appId、版本、实际状态和待办。提交后可在创服查看配置，审核通过后生效。用 `status` 或 `history` 查询审核结果、驳回原因及发布状态，按创服展示确认是否已自动发布。查询任务不触发修改或重提。
