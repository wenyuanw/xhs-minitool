import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('both ZIP audits enforce size, entry, structure and integrity limits', t => {
  const dir = mkdtempSync(join(tmpdir(), 'minitool-audit-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  execFileSync('python3', ['-c', `
from zipfile import ZipFile, ZIP_STORED, ZIP_DEFLATED
from pathlib import Path
for name in ['good','too_many','too_large','expanded','wrong_root','outside','bad_crc']:
    with ZipFile(name+'.zip', 'w', compression=ZIP_STORED if name == 'too_large' else ZIP_DEFLATED) as z:
        z.writestr('sub/index.html' if name == 'wrong_root' else 'index.html','<p>tool</p>')
        if name == 'too_many':
            for i in range(2000):
                z.writestr(f'{i}.js', '')
        if name == 'too_large':
            z.writestr('data.png', bytes(10*1024*1024))
        if name == 'expanded':
            z.writestr('data.png', bytes(30*1024*1024))
        if name == 'outside':
            z.writestr('../data.json', '{}')
        if name == 'bad_crc':
            z.writestr('app.js', 'console.log(123)', compress_type=ZIP_STORED)
p = Path('bad_crc.zip')
p.write_bytes(p.read_bytes().replace(b'log(123)', b'log(456)'))
`], { cwd: dir });
  for (const [bin, script] of [
    ['node', 'packages/minitool-pack/audit_artifact.mjs'],
    ['python3', '.agents/skills/minitool-zip-builder/scripts/audit_artifact.py'],
  ]) {
    for (const name of ['good','too_many','too_large','expanded','wrong_root','outside','bad_crc']) {
      const run = spawnSync(bin, [script, join(dir, name + '.zip')], { encoding: 'utf8' });
      assert.equal(run.status === 0, name === 'good', `${bin} ${name} ${run.stdout} ${run.stderr}`);
    }
  }
});
