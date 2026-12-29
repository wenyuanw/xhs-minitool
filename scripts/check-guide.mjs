// Maintainer command. Never run as part of site builds or offline tests.
import { readFileSync, writeFileSync } from 'node:fs';
import { guideRevisions } from '../.agents/skills/xiaohongshu-mini-tool-dev/scripts/guide-index.mjs';

const file = new URL('../docs/guide-revisions.json', import.meta.url);
const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--write')) {
  throw new Error('用法 pnpm guide:check [--write]');
}
const previous = JSON.parse(readFileSync(file, 'utf8'));
const current = await guideRevisions();
const urls = new Set([...Object.keys(previous), ...Object.keys(current)]);
const changed = [...urls].filter(url => previous[url] !== current[url]);
for (const url of changed) {
  const label = !previous[url] ? '新增' : !current[url] ? '移除' : '更新';
  console.log(label, url);
}
console.log('核对', Object.keys(current).length, '项，变化', changed.length, '项');
if (args[0] === '--write') {
  writeFileSync(file, JSON.stringify(current, null, 2) + '\n');
} else if (changed.length) {
  process.exitCode = 1;
}
