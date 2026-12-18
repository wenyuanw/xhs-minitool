#!/usr/bin/env node
// Development only. Never ship a guide client inside a mini tool.
import { queryGuide } from './guide-index.mjs';
import { tasks } from './guide-tasks.mjs';

const args = process.argv.slice(2);
const json = args.includes('--json');
const list = args.includes('--list');
const ids = args.filter(arg => arg !== '--json' && arg !== '--list' && arg !== '--');

function show(result) {
  console.log('官方专题目录 ' + result.catalog_revision);
  if (result.topics) {
    console.log('按关键词查找 → pnpm guide search 排行榜 / pnpm guide search submitScore');
    console.log('只看链接加 --list，输出 JSON 用 pnpm --silent guide <专题> --json\n\n任务');
    for (const [id, title] of Object.entries(result.tasks)) console.log(id + '\t' + title);
    console.log('\n官方专题');
    for (const [id, when] of Object.entries(result.topics)) console.log(id + '\t' + when);
    return;
  }
  if (result.note) console.log(result.note);
  for (const task of result.suggestions || []) console.log(`任务 · ${task.title} → pnpm guide ${task.id}`);
  if (!result.documents.length && !result.suggestions?.length) {
    console.log('未找到相关专题。试试更短的关键词或运行 pnpm guide 查看目录。');
  }
  for (const doc of result.documents) {
    const key = doc.topics[0] ?? doc.slug;
    console.log(`\n${doc.title} · pnpm guide ${key}\n${doc.canonical_url}`);
    if (doc.methods) console.log(doc.methods.join(' / '));
    if (doc.markdown) console.log(`修订 ${doc.revision || doc.etag || '未提供'}\n\n${doc.markdown}`);
  }
}

if (ids.includes('--help') || ids.includes('-h')) {
  console.log('pnpm guide [任务或专题 ...] [--list] [--json]\npnpm guide search <关键词或方法名 ...> [--json]');
  for (const [id, task] of Object.entries(tasks)) console.log(id + '\t' + task.title);
} else {
  try {
    const result = await queryGuide(ids, { list });
    if (json) console.log(JSON.stringify(result));
    else show(result);
  } catch (error) {
    const detail = [error.message, error.cause?.message].filter(Boolean).join(' ');
    console.error(json ? JSON.stringify({ error: detail }) : '未能完整读取官方文档。' + detail);
    process.exitCode = 1;
  }
}
