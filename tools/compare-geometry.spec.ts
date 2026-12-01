const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { spawnSync }: typeof import('node:child_process') = require('node:child_process');
const { mkdtempSync, rmSync, writeFileSync }: typeof import('node:fs') = require('node:fs');
const { tmpdir }: typeof import('node:os') = require('node:os');
const { join }: typeof import('node:path') = require('node:path');

const script = join(__dirname, 'compare-geometry.ts');
const dir = mkdtempSync(join(tmpdir(), 'compare-geometry-'));
const meta = { 视口: '390x844', 暗色: false, 路由: '/mobile', 采集间漂移元素数: 0 };
const title = { k: 'body>h1.mobile-title', fs: 14 };
const button = { k: 'body>footer>button.mobile-save', fs: 14 };

function snapshot(name: string, elements: Array<typeof title>) {
  const file = join(dir, `${name}.json`);
  writeFileSync(file, JSON.stringify({ meta, elements }));
  return file;
}

function compare(before: string, after: string, expected: number, ...flags: string[]) {
  const result = spawnSync(process.execPath, [script, before, after, ...flags], { encoding: 'utf8' });
  assert.ifError(result.error);
  assert.equal(result.status, expected, `${result.stdout}\n${result.stderr}`);
  return result;
}

try {
  const before = snapshot('before', [title, button]);
  const unchanged = snapshot('unchanged', [title, button]);
  const drift = snapshot('drift', [{ ...title, fs: 15 }, button]);
  const vanished = snapshot('vanished', [title]);

  assert.match(compare(before, unchanged, 0).stdout, /版面几何无变化/);
  assert.match(compare(before, drift, 1).stdout, /字号: 14 -> 15/);
  assert.match(compare(before, vanished, 0).stdout, /消失 1/);
  console.log(
    'PASS two-argument geometry comparison preserves exit codes for unchanged, 1px drift, and vanished elements',
  );

  compare(before, unchanged, 0, '--require-present', 'mobile-title', '--require-present', 'mobile-save');
  compare(vanished, unchanged, 0, '--require-present', 'mobile-save');
  const presence = compare(
    before,
    vanished,
    1,
    '--require-present',
    'mobile-title',
    '--require-present',
    'mobile-save',
  );
  assert.match(presence.stderr, /--require-present "mobile-save" 失败/);
  compare(vanished, vanished, 1, '--require-present', 'mobile-save');
  console.log('PASS --require-present blocks a missing mobile button, including when absent in both snapshots');

  compare(before, vanished, 0, '--max-vanished', '1');
  const limit = compare(before, vanished, 1, '--max-vanished', '0');
  assert.match(limit.stderr, /--max-vanished 0 失败：消失 1 个元素/);
  assert.match(limit.stderr, /body>footer>button\.mobile-save/);
  compare(before, vanished, 1, '--require-present', 'mobile-save', '--max-vanished', '0');
  compare(before, vanished, 2, '--max-vanished', '-1');
  console.log('PASS --max-vanished 0 blocks the removed mobile button and reports its key');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
