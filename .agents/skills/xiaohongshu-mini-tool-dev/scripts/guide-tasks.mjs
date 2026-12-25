// Shared by the development CLI and the static documentation site.
// Only task mappings live here. The document list and contents come from the official Guide.
export const guide = 'https://miniapp-sandbox.xiaohongshu.com/minitool/guide';
export const tasks = {
  notices: { title: '平台通知、权限与接口下线', section: 'notices' },
  core: { title: '官方核心文档', section: 'core' },
  migrate: { title: '新建或迁移离线 H5', topics: ['h5.rewrite', 'h5.compat', 'compat', 'resource-rules', 'restrictions'] },
  api: { title: '平台 API 清单、调用约定与版本判断', topics: ['api.index', 'api.call', 'api.client-version'] },
  featured: {
    title: '创服重点能力、赞赏与权限通知',
    topics: ['permissions', 'api.index', 'api.call', 'api.client-version', 'api.cloud-storage',
      'api.leaderboard', 'api.reward', 'api.close-retention', 'api.ai-text', 'api.share', 'api.post-note', 'api.follow-author'],
    note: '付费模式、价格与赞赏可在创服或具备资格时通过第三方 Agent 提审配置；首次发布选定免费或付费后不能互换。请核对当前 API 清单及服务协议，赞赏不能用作购买凭据。\nhttps://creator.xiaohongshu.com/new/red-app\nhttps://agree.xiaohongshu.com/h5/terms/ZXXY20260630004/-1',
  },
  leaderboard: {
    title: '排行榜 · 提交成绩与查询名次',
    topics: ['permissions', 'api.client-version', 'api.call', 'api.leaderboard'],
  },
  cloud: {
    title: '云存储 · 同步数据与迁移旧存档',
    topics: ['storage', 'api.client-version', 'api.call', 'api.local-storage', 'api.cloud-storage', 'api.leaderboard'],
  },
  album: { title: '图片、视频和 Live Photo 保存到相册', topics: ['api.save-media', 'api.client-version', 'api.call', 'api.temp-file'] },
  fullscreen: { title: '全屏笔记、顶部避让与分享', topics: ['fullscreen-note', 'api.window', 'api.client-version', 'api.call', 'api.share'] },
  graphics: { title: '游戏、WebGL、Worker 与真机指标', topics: ['perf.graphics', 'worker', 'perf.metrics'] },
  ship: { title: 'ZIP 验收、首屏与发布权限', topics: ['h5.zip', 'perf.startup', 'perf.build', 'asset-hosting', 'permissions'] },
  agent: {
    title: 'Agent 托管、高级能力与付费赞赏配置',
    topics: ['agent-workflow', 'agent-setup', 'permissions', 'api.ai-text', 'api.leaderboard', 'api.reward', 'api.close-retention'],
  },
};
