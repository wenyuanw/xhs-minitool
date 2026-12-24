// Keep standalone scaffolds, repository examples and published CLI scripts in sync.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const checking = process.argv.includes('--check');
const dev = 'xiaohongshu-mini-tool-dev';
const zip = 'minitool-zip-builder';
const root = '.agents/skills';
const template = 'packages/create-minitool/template';
let changes = 0;

function sync(source, target) {
  if (existsSync(target) && readFileSync(target).equals(readFileSync(source))) return;
  changes++;
  if (checking) {
    console.error('Out of sync:', target);
    process.exitCode = 1;
  } else {
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(source, target);
  }
}

function syncTree(source, target) {
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    if (['.DS_Store', '__pycache__'].includes(entry.name)) continue;
    const args = [join(source, entry.name), join(target, entry.name)];
    if (entry.isDirectory()) syncTree(...args);
    else if (entry.isFile()) sync(...args);
  }
}

for (const file of ['test_validate_xhs_tool.py', 'validate_xhs_tool.py']) {
  sync(join('packages/minitool-validate/scripts', file), join(root, dev, 'scripts', file));
}
sync(join(root, zip, 'scripts/audit_artifact.mjs'), 'packages/minitool-pack/audit_artifact.mjs');
sync(join(root, dev, 'references/native-apis.md'), join(root, zip, 'references/jsbridge-api.md'));
sync(join(root, dev, 'references/container-capabilities.md'), join(root, zip, 'references/device-capabilities.md'));
sync(join(root, dev, 'references/agent-management.md'), join(root, zip, 'references/agent-management.md'));
sync('shared/mini-client.js', join(template, 'src/lib/mini-client.js'));
for (const file of ['minitool.js', 'counter.js', 'mini-client.js']) {
  sync(join(template, 'src/lib', file), join('apps/hello-minitool/src/lib', file));
}
for (const name of [dev, zip]) {
  const source = join(root, name);
  syncTree(source, join(template, source));
  for (const app of readdirSync('apps')) {
    const target = join('apps', app, source);
    if (existsSync(target)) syncTree(source, target);
  }
}
console.log(`${changes} file(s) ${checking ? 'out of sync' : 'updated'}`);
