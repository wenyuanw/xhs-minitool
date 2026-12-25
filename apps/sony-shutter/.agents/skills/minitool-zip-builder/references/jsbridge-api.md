# 平台能力与接入示例

2026-12-25 核对[官方 API 一览](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-list)。新任务用 `pnpm guide featured` 读取当前专题与下线通知。示例从脚手架 `src/main.js` 调用，先从 `./lib/minitool.js` 导入 `callMiniTool` 和 `generateText`。新版模板可用 `await hasMiniToolMethods(9510, ['submitScore', 'getRankList', 'getMyRank'])` 预检版本和方法（从同一模块导入），仍需处理实际调用失败。带 await 的调用放在异步函数内，调用方捕获错误、保留用户输入并提示处理方式。无此辅助模块的项目按下方调用约定直接使用 SDK。

## 创服重点能力

### 1. 付费功能

可在[创作服务平台](https://creator.xiaohongshu.com/new/red-app)或在具备资格时通过第三方 Agent（`redapp-cli`）提审配置付费模式、价格与赞赏，开通条件与创服一致。[小工具服务协议第六章](https://agree.xiaohongshu.com/h5/terms/ZXXY20260630004/-1)规定首次发布选定免费或付费模式后不能互换，定价与调整以当前平台规则为准。设置前确认用户意图。分别验证未购买、已购买和再次进入。当前公开 API 清单没有下单、查单或校验购买权益的方法，不在 H5 自建支付或用本地标记放行。

[赞赏](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-reward)与[关闭挽留](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-close-retention)要求 9.53.3+。创服已开通才展示主动触发的 `rewardAuthor()`。`setCloseRetentionEnabled({ enabled: true })` 依赖赞赏，仅当前容器有效，默认关闭。两者都不能证明付款或返回金额。

### 2. [云存储](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-cloud-storage) · 9.51+

运行 `pnpm guide cloud`。同一账号在本工具内跨设备恢复。只同步用户需要的业务字段，先读完所有页再合并。多端更新没有版本锁，按业务记录解决冲突并保留删除状态。每批最多 100 条，单条 `content` 为完整对象，序列化后最多 65536 UTF-8 字节。`updateCloudStorage` 按 id 整行覆盖，`removeCloudStorage` 传非重复 `ids`，删除不可恢复。分页保持查询条件并沿用 `nextCursor`。读取失败不能显示为空。

```js
// draftId 在创建草稿时生成并随草稿保留。结果不确定时，下次只做查询。
async function addDraft(draftId, text) {
  const collection = 'drafts';
  try {
    const { data } = await callMiniTool('addCloudStorage', {
      collection, items: [{ content: { draftId, text } }],
    });
    const item = data[0]; // 新增按输入顺序对应
    if (item.status === 'SUCCESS') return item.id;
    if (item.status === 'FAILED') throw new Error('未能保存草稿');
  } catch (error) {
    if (error.errCode !== 2004) throw error;
  }
  return findDraft(collection, draftId);
}

async function findDraft(collection, draftId) {
  let cursor;
  do {
    const query = cursor ? { collection, cursor } : { collection };
    const page = await callMiniTool('queryCloudStorage', query);
    const match = page.items.find(row => row.content.draftId === draftId);
    if (match) return match.id;
    cursor = page.nextCursor;
  } while (cursor);
  return null; // 仍待确认，保留本地草稿
}
```

逐项判断 `SUCCESS`、`FAILED`、`UNKNOWN`。错误 2004 也需查询核对。1006 或 10003 拒绝时隐藏云端入口，保留本地草稿。云存储和排行榜均应节流、缓存，遇 2009 降频，禁止游戏逐帧调用。

### 3. [排行榜](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-leaderboard) · 9.51+

运行 `pnpm guide leaderboard`。`submitScore` 必须在创服勾选**用户头像昵称授权**。仅在结算时提交有限绝对分数（±1,000,000 内）。榜位 1–5，周期 `all/month/week/day`。一次提交覆盖四个周期，各自保留最高分。榜单按周期缓存 30–60 秒，提交成功后失效。昵称仅在内存中展示，允许为空。

```js
await callMiniTool('submitScore', { board: 1, score });
const filter = { board: 1, period: 'week' };
const { data } = await callMiniTool('getRankList', filter); // 前 100 名，不传 limit
const mine = await callMiniTool('getMyRank', filter);
const label = { OVER_LIMIT: '500+', NO_SCORE: '本期无成绩', NOT_PARTICIPATING: '未参与' };
rankEl.textContent = mine.status === 'EXACT' ? String(mine.rank) : label[mine.status] || '排名待确认';
```

1005 或 10003 拒绝时隐藏榜单，2002 尚未就绪时显示加载状态并有限退避。只有成功返回的空列表能表示空榜。

### 4. [AI 文本生成](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-ai) · appId 内测加白

`window.xhs.AI.createModel('DeepSeek-V4.1-Flash-1017').generateText({ messages })` 只提供非流式文本。可选 `dots-3-note-prev`。依据[模型下线通知](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/notice-ai-text-model-retirement)清理旧模型。禁带第三方密钥、服务地址或外部请求。上传或通过第三方 Agent 提审时须勾选高级能力「AI 对话能力」（按当次 `config` 将 `ai_chat` 合并入 `advancedAbilities`），未勾选则无法使用 AI 对话。

```js
const { text, requestId } = await generateText([{ role: 'user', content: input.value }]);
output.textContent = text;
```

自行裁剪上下文，`system/user/assistant` 合计最多 40 条、12000 字符，`max_output_tokens` 至多 2048，`temperature` 0–1.5。内测每人每天最多 100 次。处理空 `choices`、`AI_NOT_ALLOWED`、`AI_QUOTA_EXCEEDED`、`AI_CONTENT_BLOCKED`。排障保留 `request_id`，避免记录用户正文。

### 5. [分享](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-share) · 9.53+ 仅全屏

用户点击时调用 `await callMiniTool('share', { type: 'card' })`。图片模式传 `{ type: 'image', image_resource: imagePath }`，仅站内私信用指定图片，站外使用页面截图海报。每用户每工具每天最多 10 次，防止重复唤起。处理 15501 素材、15502 模拟器、非全屏或重复发起、15503 频控。取消也可能 resolve，不能据此认定已送达。

### 6. [发布笔记](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-post-note)

```js
await callMiniTool('postNote', {
  title: '我的作品',
  content: '记录今天的创作',
  mediaInfo: { image_resources: [{ url: imagePath }] },
});
```

用户可继续编辑或取消。成功仅说明用户点击了发布，审核结果另查。标题最多 20 字，正文最多 1000 字。`mediaInfo` 至少一种媒体，可组合。`image_resources` 为 1–18 张图片，`video_resources` 为单个 `{ video_url, cover_url? }`，`live_photo_resources` 为 1–18 组 `{ url, video_url }`。实况与可选 `pageType`（`video_publish/photo_publish/slides_edit`）要求 9.43+。使用本地路径或媒体 Data URI。

## 调用约定与数据

- [调用约定](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-convention)由容器注入 `window.xhs.miniTool`，AI 单独在 `window.xhs.AI`。一次性方法使用 Promise 或回调之一。传 `success/fail/complete` 任一回调返回 undefined。成功检查 `errMsg` 和业务字段，失败保留 `errMsg/errCode`。脚手架的 `callMiniTool(name, options)` 只处理已收录的 Promise 方法和版本，参数、权限、全屏条件和逐项结果由调用方处理。
- [版本](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-version)先查 `window.xhs.launchOptions.miniToolEnv.buildVersion`，无效时查 `miniTool.getLaunchOptions()` 同字段。仅接受至少七位、首位非零的十进制数字字符串或安全整数，去掉末三位编译序号。`9462004` 得 `9462`，未知用 `null`，不启用标明最低版本的方法。未标最低版本仍检查方法与实际返回。
- [本地 Storage](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-storage)从 9.46.0 起使用。`setStorage({ key, data: JSON.stringify(value), encrypt })` 要确认 `setStorage:ok`，`getStorage({ key, encrypt })` 先判断 `data === null || data === ''` 再解析，读写加密选项一致。单 key 1 MB，总计 10 MB。`getStorageInfo()` 返回 `keys/usedBytes/limitBytes`。只删自己的数据用 `removeStorage({ key })`，明确重置整工具才用 `clearStorage()`。
- 只有已知低于 9.46.0 且确需兼容才使用浏览器存储。未知版本、无 SDK、缺方法、拒绝、超额和失败均保留内存并提示。升级先调查旧 key、归属和格式，容器已有数据优先。确认缺失才读取校验旧值，逐条写入并读回核对，全部成功再结束迁移。失败留旧副本，避免双写和重复覆盖。
- [文件系统](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-file-system)9.49+ 在 `miniToolEnv.userDataPath` 下拼相对路径。`saveFile` 移动临时文件。`writeFile/appendFile/readFile` 使用 utf8 或 base64，按 `getFileStorageInfo` 的读写分片上限串行处理。`readDir/statFile/mkdir/unlink` 限当前工具，文件句柄原样使用，清数据后可能丢失。

## 媒体、交互和设备

| 专题 | 接入要点 |
|---|---|
| [保存媒体](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-save-media) | 新接入优先 `saveMediaToPhotosAlbum({ items })`。用户主动操作，图片和视频传 `{ type: 'image' 或 'video', filePath }`，9.56+ 实况传 `{ type: 'livePhoto', coverFilePath, videoFilePath }`，Android 实况视频限 MP4。仅接受当前工具 `xhsfile://` 或匹配的 Data URI。顶层成功仍可能全部失败，逐项检查 `results[index].errCode === 0`。 |
| [单图](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-save-image)与[临时文件](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-write-temp-file) | `saveImageToPhotosAlbum({ filePath })` 9.42+ 仍可用。`writeTempFile({ data })` 支持 base64，可带 Data URI 前缀，限常见 png/jpeg/webp/gif/mp4。临时路径即用即弃，不传网页 Blob URL。 |
| [评论](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-interaction) | 9.49+ `interactionOpenApi({ payload, saveToAlbum })` 会关闭工具再路由。`payload.action` 为 `post_comment`，图片须本地文件句柄，`miniToolSnapshotInfo` 为不超过 2 KB 的 JSON 字符串。`saveToAlbum` 默认 true。区分 `routed` 和 `savedToAlbum`。 |
| [窗口](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-window-info) | 9.49+ `getWindowInfo()`，9.55+ 新容器可返回 `menuButtons.capsule`。优先避让有效胶囊，否则看 back/me/share。取可见矩形 bottom 与 safeArea.top 最大值，不叠加状态栏。 |
| [定位](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-location) | 9.49+ `getLocation({ type: 'gcj02' })` 或 wgs84，主动授权、仅单次。坐标可能缺失或为零，用有限数判断，不记录精确位置。 |
| [振动](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-vibrate)和[陀螺仪](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-gyroscope) | 9.50+ `vibrateShort({ type })` 传 light/medium/heavy，或 `vibrateLong()`。同步 `onGyroscopeChange(fn)` 后异步 `startGyroscope({ interval: 'ui' })`，角速度单位 rad/s。结束时 `stopGyroscope()` 并在 finally 同步 `offGyroscopeChange(fn)`。 |
| [常亮](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-keep-screen-on) | 9.55+ `setKeepScreenOn({ keepScreenOn: true })`，结束传 false。模拟器不体现实际效果。 |
| [关注作者](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/notice-follow-popup-retirement) | 关注弹窗已下线，移除相关调用，引导用户使用右上角「更多」中的关注入口。 |
