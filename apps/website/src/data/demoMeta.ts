export type DemoCategoryId = 'game' | 'creative' | 'utility' | 'starter';

export interface DemoCategory {
  id: 'all' | DemoCategoryId;
  label: string;
}

export interface DemoMeta {
  category: DemoCategoryId;
  categoryLabel: string;
  badge: string;
  tags: string[];
  surface: string;
  devCommand: string;
  highlights: string[];
}

export const demoCategories: DemoCategory[] = [
  { id: 'all', label: '全部' },
  { id: 'game', label: '互动游戏' },
  { id: 'creative', label: '图片创作' },
  { id: 'utility', label: '实用工具' },
  { id: 'starter', label: '起步模板' },
];

export const demoMetaMap: Record<string, DemoMeta> = {
  'football-catch': {
    category: 'game',
    categoryLabel: '互动游戏',
    badge: '单局得分榜',
    tags: ['排行榜', '30秒挑战'],
    surface: 'radial-gradient(circle at 22% 18%, #e4fbf0 0%, #f0fdf6 46%, #f8faf8 100%)',
    devCommand: 'pnpm dev:football-catch',
    highlights: [
      '展示单局结算后提交得分到公开排行榜的完整流程',
      '包含头像昵称授权判断、未授权降级与窄屏结算页适配',
      '纯本地物理与音效，断网也能畅玩 30 秒接球挑战',
    ],
  },
  gegetu: {
    category: 'creative',
    categoryLabel: '图片创作',
    badge: '拼图发笔记',
    tags: ['发笔记', '离线拼图'],
    surface: 'radial-gradient(circle at 78% 18%, #fff1e6 0%, #fff7f0 48%, #faf8f6 100%)',
    devCommand: 'pnpm dev:gegetu',
    highlights: [
      '最多支持 12 张图片离线拼接成一张长图或宫格图',
      '演示携带导出图片与教程文案唤起小红书发布笔记',
      '内置示例图打包进产物，无网络依赖也能即刻体验',
    ],
  },
  'hello-minitool': {
    category: 'starter',
    categoryLabel: '起步模板',
    badge: '起步模板',
    tags: ['脚手架', '本地存储'],
    surface: 'radial-gradient(circle at 50% 14%, #ffe9ed 0%, #fff5f6 52%, #fafafa 100%)',
    devCommand: 'pnpm dev',
    highlights: [
      '与 create-xhs-minitool 生成项目同款的最小起步结构',
      '示范容器顶栏安全避让、居中品牌头与主题色配置',
      '内置推荐的容器本地 Storage 读写、区分空值与失败写法',
    ],
  },
  'momo-avatar-maker': {
    category: 'creative',
    categoryLabel: '图片创作',
    badge: '头像 DIY',
    tags: ['头像创作', '离线可用'],
    surface: 'radial-gradient(circle at 24% 20%, #f4edff 0%, #fff1f6 52%, #fbf9fc 100%)',
    devCommand: 'pnpm dev:momo-avatar-maker',
    highlights: [
      '离线合成 momo 风格头像，支持模板换装与上传照片装饰',
      '纯前端 Canvas 图层绘制与导出，无需请求外部图片服务',
      '展示多页面组件拆分与移动端触摸拖拽装饰交互',
    ],
  },
  'shu-emoji': {
    category: 'utility',
    categoryLabel: '实用工具',
    badge: '跨端云同步',
    tags: ['云存储', '表情查询'],
    surface: 'radial-gradient(circle at 80% 16%, #ffe6ef 0%, #fff4f8 50%, #fbfafb 100%)',
    devCommand: 'pnpm dev:shu-emoji',
    highlights: [
      '示范「我的收藏」使用平台云存储跨设备合并与同步',
      '写入结果不确定时先查询核对，避免重复新增或覆盖',
      '顶部安全区避让与居中品牌区的官方参考实现',
    ],
  },
  'slow-paddle': {
    category: 'game',
    categoryLabel: '互动游戏',
    badge: '漂流距离榜',
    tags: ['排行榜', '像素风'],
    surface: 'radial-gradient(circle at 20% 82%, #e6f6fb 0%, #f0f9fc 48%, #f8fbfc 100%)',
    devCommand: 'pnpm dev:slow-paddle',
    highlights: [
      '像素水域漂流玩法，挑战模式接入公开排行榜比拼距离',
      '包含路线地图、纪念明信片生成与普通关卡本机存档',
      '适配 320px 小屏与多种宽高比，兼顾沉浸与可读性',
    ],
  },
  'sony-shutter': {
    category: 'utility',
    categoryLabel: '实用工具',
    badge: '本地 EXIF',
    tags: ['EXIF解析', '相机工具'],
    surface: 'radial-gradient(circle at 74% 16%, #eceef1 0%, #f4f4f6 52%, #fafafa 100%)',
    devCommand: 'pnpm dev:sony-shutter',
    highlights: [
      '纯本地解析索尼与尼康相机原图，读取快门次数与拍摄参数',
      '照片不会上传任何服务器，充分保护摄影师隐私',
      '示范二进制文件读取与结构化参数卡片展示',
    ],
  },
};

export function getDemoMeta(id: string): DemoMeta {
  return (
    demoMetaMap[id] ?? {
      category: 'utility',
      categoryLabel: '实用工具',
      badge: '社区示例',
      tags: ['离线 H5', '示例'],
      surface: 'radial-gradient(circle at 50% 15%, #ffedf0 0%, #f7f7f8 65%)',
      devCommand: `pnpm dev:${id}`,
      highlights: [
        '内置可运行的小红书离线 H5 示例项目',
        '使用统一 Vite 配置编译并打包为合规 zip',
      ],
    }
  );
}
