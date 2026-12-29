# 排行榜与收藏云同步验收

此清单供创服手机预览使用。开发验证运行 `pnpm test:tools`、`pnpm --filter slow-paddle test`、`pnpm site:build` 和 `pnpm validate`。普通网页缺少平台 SDK，默认隐藏入口。测试桩只验证调用和交互，无法确认真实账号权限、平台数据或服务状态。

## 上传前

- 分别核对三款工具的 appId、版本、ZIP 与权限。保留原来的价格与赞赏设置。完整核对当次 `config`，不要用空数组清除已有选择。详见[Agent 管理](../.agents/skills/xiaohongshu-mini-tool-dev/references/agent-management.md)。
- 绿茵门神和慢桨同时开启排行榜和用户头像昵称授权。两处都含 `apiCloudStore`。慢桨还要保留相册权限 `photos`。薯 Emoji 仅使用个人云存储，不据此申请头像昵称。
- 按当前创服口令校验。获得授权后才上传预览，记录实际客户端版本和设备系统。使用最终包在 Android 和 iOS 上验收。送审前取得本次预览通过、资料核对和提交授权。

## 绿茵门神与慢桨

1. 首页进周榜，在日、周、月、总榜间快速切换。检查本人精确排名、500 名以外、本期无成绩和未参与。榜单只显示平台返回的前 100 名，昵称不写入存档。
2. 绿茵门神分别测试时间结束和生命用尽。每局只提交一次本局分数，本机最高纪录单独保存。慢桨分别测试主动靠岸和三颗心用尽，核对本次米数。普通关卡、看手记和制作明信片不提交。
3. 提交后马上打开榜单，应等提交结束再更新。重复查看同周期沿用 45 秒内缓存。断网仍可结算，未确认的成绩不自动补交。榜单尚未就绪时有限退避，不能显示成空榜。未授权时隐藏入口，原玩法可用。

## 薯 Emoji

1. 设备 A 保留旧收藏，新增一个表情。进入「我的收藏」点击「立即同步」。设备 B 登录同一小红书账号，打开同一版本并点同步。核对合并结果，搜索和最近使用记录各自留在本机。
2. B 取消其中一项并同步。A 新增另一项再同步，核对旧项不会恢复。再次收藏后同步，两端应保留新操作。每个表情独立记录时间，相同时间以取消为准。设备时钟偏差或两端同时修改同一个表情可能影响取舍，平台整行更新没有版本锁。
3. 断网或读取失败时保留本机收藏，恢复后重新点击。对批量部分成功逐条核对。结果为 `UNKNOWN` 或错误码 2004 时重新查询，重启后也不盲目补写。未授权时只保留本机操作。旧存档迁移另见[本机存储验收](storage-preview.md)。

## 核对依据

2026-12-30 通过官方 Guide 核对。两款游戏使用公开排行榜，与白名单内测的好友榜独立。再次开发时运行 `pnpm --silent guide leaderboard cloud notices --json` 读取当期规则。

- [权限校验升级](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/notice-permission-check) `static-ea37c335e8f8f79e87de3625c7ff4a1f68f886b142f227e00cba3efc6fbf473b`
- [miniTool 调用约定](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-convention) `static-af715af9e7f4568d4e4fe76b7919cfb88ef62f172355455299bdc7810c032c4a`
- [客户端版本判断](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-version) `static-1a12c22109d13127501d70ddac80cc334369c1a1a664ee53bc7a15fab569f613`
- [云存储](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-cloud-storage) `static-291b62e454c730769be241efa5e007a2fb0d0bed6aee55fd1fac1d818491376a`
- [排行榜](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-leaderboard) `static-7a27c669b71391ff93d07549c0f97bb0461c657f5723fa54f8bd30c5a462a796`
- [rewardAuthor 赞赏](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-reward) `static-7441afc8a86e2938190135bae323443d994f123f45da2eb4a89d78e37ac699f5`
- [setCloseRetentionEnabled 赞赏挽留开关](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-close-retention) `static-c4068153957e2ece6c29dda9101911ca0c4f7d4a8a29345342773ae939b2b7b5`
- [数据存储](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/capability-storage) `static-a8c40af3f8521529000fd12276d110a51fbf7fde3c75f2c53b73cd522bd66ae2`
- [Storage 小工具本地缓存](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-storage) `static-2cbc6c80d461fca86d08c34c9bb202d5033dab657cffd9ed5d8904fae1cf6e06`
