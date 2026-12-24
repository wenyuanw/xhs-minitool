# 薯 Emoji 和绿茵门神的存储验收

本页验证本机记录。历史浏览器数据没有单独的账号字段，也没有显式过期时间。新版薯 Emoji 在用户点击同步时合并收藏，绿茵门神在支持排行榜的客户端提交本局分数。跨设备行为另见[平台能力验收](platform-preview.md)。只在本人设备和对应创服账号下测试，不要为验证清理缓存、卸载客户端或重置记录。

## 扫码后怎么检查

在 Android 和 iOS 上分别记录手机系统、小红书版本、当前时间、预览包和结果。使用同一账号、同一台设备和同一个预览码，退出容器后重新扫码。若平台将正式版与预览版的存储隔离，旧数据迁移单独标记「无法验证」。

| 工具 | 第一次打开 | 退出后重新扫码 |
| --- | --- | --- |
| 薯 Emoji | 先核对已有收藏，搜「开心」，点一个表情并收藏 | 确认收藏、最近使用和搜索历史都存在。取消收藏再重进，检查旧收藏没有被重新导入 |
| 绿茵门神 | 记下原最高分和音效状态，切换音效，完成一局。比赛中切后台几秒再回来 | 检查最高分只增不减、音效设置保持、回前台只恢复一次计时。音效播放可能还需要点一下页面 |

出现「仅本次有效」「本次最高分」「未确认保存」时保留原有记录，记录设备、版本和提示，按未通过处理。预览扫码成功仅代表可打开页面。仅凭模拟器或空存档不能确认历史迁移成功。

## 开发侧复验

在仓库根目录运行 `pnpm test:tools`、`pnpm --filter shu-emoji --filter football-catch build` 和 `pnpm --filter shu-emoji --filter football-catch validate`。存档按每个工具一份 JSON 写入，读取或迁移失败时保护旧值，写入按触发顺序执行。已明确低于 9.46 的老客户端保留兼容路径，普通网页预览不能验收容器持久化。

本次通过 `pnpm --silent guide storage api.local-storage api.client-version api.call notices --json` 核对官方规范。复验时重新查询当前修订。

- [容器本地存储](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-storage) `static-2cbc6c80d461fca86d08c34c9bb202d5033dab657cffd9ed5d8904fae1cf6e06`
- [客户端版本判断](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-version) `static-1a12c22109d13127501d70ddac80cc334369c1a1a664ee53bc7a15fab569f613`
- [调用约定](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-convention) `static-af715af9e7f4568d4e4fe76b7919cfb88ef62f172355455299bdc7810c032c4a`
