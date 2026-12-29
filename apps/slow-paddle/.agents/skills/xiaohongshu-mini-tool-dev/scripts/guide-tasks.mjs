// Shared by the development CLI and the static documentation site.
// Only task mappings live here. The document list and contents come from the official Guide.
export const guide = 'https://miniapp-sandbox.xiaohongshu.com/minitool/guide';
export const tasks = {
  notices: { title: '平台通知、权限与接口下线', section: 'notices', keywords: ['getFollowStatus', 'followAuthor'] },
  core: { title: '官方核心文档', section: 'core' },
  migrate: { title: '新建或迁移离线 H5', topics: ['h5.rewrite', 'h5.compat', 'compat', 'resource-rules', 'restrictions'] },
  api: { title: '平台 API 清单、调用约定与版本判断', topics: ['api.index', 'api.call', 'api.client-version'] },
  featured: {
    title: '平台重点能力、内测接口与权限通知',
    topics: ['permissions', 'api.index', 'api.call', 'api.client-version', 'api.cloud-storage',
      'api.leaderboard', 'api.friend-rank', 'api.reward', 'api.close-retention', 'api.ai-text', 'api.share',
      'api.post-note', 'api.image-processing', 'image-creation', 'api.follow-author'],
    note: '付费模式、价格与赞赏可在创服或具备资格时通过第三方 Agent 提审配置；首次发布选定免费或付费后不能互换。请核对当前 API 清单及服务协议，赞赏不能用作购买凭据。\nhttps://creator.xiaohongshu.com/new/red-app\nhttps://agree.xiaohongshu.com/h5/terms/ZXXY20260630004/-1',
  },
  leaderboard: {
    title: '公开排行榜 · 提交成绩与查询名次',
    topics: ['permissions', 'api.client-version', 'api.call', 'api.leaderboard'],
  },
  'friend-rank': {
    title: '好友榜（内测）· 上报成绩与打开榜单',
    topics: ['permissions', 'api.client-version', 'api.call', 'api.friend-rank'],
    keywords: ['friendScore'],
  },
  invite: {
    title: '活动邀请 · 分享、新人判定与进度',
    topics: ['api.client-version', 'api.call', 'fullscreen-note', 'api.share'],
    keywords: ['activityId', 'viaInvite', 'isNewUser', 'newInviteCount'],
  },
  cloud: {
    title: '云存储 · 同步数据与迁移旧存档',
    topics: ['storage', 'api.client-version', 'api.call', 'api.local-storage', 'api.cloud-storage', 'api.leaderboard'],
  },
  image: {
    title: '图像创作 · 选图、处理（内测）与导出',
    topics: ['image-creation', 'api.client-version', 'api.call', 'api.image-processing', 'api.temp-file', 'api.save-media', 'api.post-note'],
    keywords: ['chooseMedia', 'algorithmId'],
  },
  album: { title: '图片、视频和 Live Photo 保存到相册', topics: ['api.save-media', 'api.client-version', 'api.call', 'api.temp-file', 'image-creation'] },
  fullscreen: { title: '全屏笔记、顶部避让与分享', topics: ['fullscreen-note', 'api.window', 'api.client-version', 'api.call', 'api.share'] },
  graphics: { title: '游戏、WebGL、Worker 与真机指标', topics: ['perf.graphics', 'worker', 'perf.metrics'] },
  ship: { title: 'ZIP 验收、首屏与发布权限', topics: ['h5.zip', 'perf.startup', 'perf.build', 'asset-hosting', 'permissions'] },
  agent: {
    title: 'Agent 托管、高级能力与付费赞赏配置',
    topics: ['agent-workflow', 'agent-setup', 'permissions', 'api.ai-text', 'api.leaderboard', 'api.reward', 'api.close-retention'],
  },
};
