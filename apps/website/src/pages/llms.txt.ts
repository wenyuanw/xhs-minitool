import type { APIRoute } from 'astro';
import { guide, references, tasks } from '../data/guide';

export const GET: APIRoute = ({ site }) => {
  const page = (path: string) => new URL(path, site).href;
  const links = Object.entries(references).map(([id, text]) =>
    `- [${text.split('\n')[0].replace(/^# /, '')}](${page('/docs/' + id + '.md')})`);
  const commands = Object.entries(tasks).map(([id, task]) =>
    `- \`pnpm guide ${id}\` — ${task.title}`);
  const index = `# XHS MiniTool

> 面向小红书小工具开发者的社区脚手架。提供 Vite 模板、平台接口示例、离线 ZIP 构建与校验、Agent 托管指南。

用 \`npx create-xhs-minitool@latest my-tool\` 创建项目，进入目录后运行 \`pnpm install\` 和 \`pnpm dev\`。用 \`pnpm build\` 生成 ZIP，运行 \`pnpm validate\` 检查。仅本地开发无需账号授权。

## 项目 Markdown

${links.join('\n')}

## 实时查询

在仓库或带 guide 脚本的项目根目录运行。先用 \`pnpm guide search submitScore\` 或中文关键词查找专题。用 \`pnpm guide api.leaderboard\` 读取专题及相关通知。可组合多个任务或专题，追加 \`--list\` 仅列出链接。需要机器可读的正文和修订号时运行 \`pnpm --silent guide notices --json\`。

${commands.join('\n')}

## 小红书官方来源

平台规则以当次官方正文和通知为准。引用时保留网页链接和实际正文修订号。使用创作服务平台当次口令指定的版本，按用户授权范围操作。

- [官方文档索引](${guide}/llms.txt)
- [专题 ID 和正文链接](${guide}/docs/topics.json)
- [按任务选择专题](${guide}/skill.md)
- [官方开发环境配置](${guide}/install.md)

## Optional

- [快速开始](${page('/docs/getting-started/')})
- [官方资源与命令选择](${page('/docs/official-resources/')})
- [打包与校验](${page('/docs/packaging/')})
- [示例项目](${page('/demos/')})
- [源码](https://github.com/wenyuanw/xhs-minitool)
`;
  return new Response(index, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
